import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { chromium, request } from "@playwright/test";
import { defaultAppearance, inventory, profiles, signIn, statesFor } from "./ui-audit-states.mjs";
import { captureState, checkAccessibility, tags, writeReport } from "./ui-audit-report.mjs";

const repo = fileURLToPath(new URL("../../", import.meta.url));
const { values: options } = parseArgs({ options: {
  quick: { type: "boolean" }, "fail-on-a11y": { type: "boolean" }, help: { type: "boolean" },
} });

if (options.help) {
  console.log("npm run audit:ui -- [--quick] [--fail-on-a11y]");
  console.log("Use JB_E2E_URL for a test origin on port 8097. Use JB_E2E_USER and JB_E2E_PASS or tools/perf-test-login.txt.");
} else {
  await run();
}

async function credentials() {
  const { JB_E2E_USER: username, JB_E2E_PASS: password } = process.env;
  if (username && password) return { username, password };
  if (username || password) throw new Error("Set both test credential variables or leave both unset.");
  const local = await readFile(path.join(repo, "tools", "perf-test-login.txt"), "utf8").catch(() => "");
  const user = local.match(/^user\s*:\s*(.+)\s*$/mi)?.[1]?.trim();
  const pass = local.match(/^password\s*:\s*(.+)\s*$/mi)?.[1]?.trim();
  if (!user || !pass) throw new Error("Test credentials are missing.");
  return { username: user, password: pass };
}

function targetOrigin() {
  const url = new URL(process.env.JB_E2E_URL || "http://192.168.0.8:8097");
  if (!["http:", "https:"].includes(url.protocol) || url.port !== "8097" || url.username || url.password ||
      url.pathname !== "/" || url.search || url.hash) {
    throw new Error("The audit requires an HTTP(S) test origin on port 8097.");
  }
  return url.origin;
}

async function getJson(client, route) {
  const response = await client.get(route, { maxRedirects: 0, timeout: 10000 });
  if (!response.ok()) throw new Error(`Discovery request ${route} returned ${response.status()}.`);
  return response.json();
}

async function newContext(browser, origin, profile, report) {
  const context = await browser.newContext({
    ...profile.device, baseURL: origin, colorScheme: "dark", reducedMotion: "reduce", serviceWorkers: "block",
  });
  const theme = { id: "default" };
  await context.addInitScript(({ appearance, theme, origin }) => {
    if (location.origin !== origin) return;
    localStorage.setItem("jitterbug.appearance", JSON.stringify(appearance));
    localStorage.setItem("jitterbug.theme", JSON.stringify(theme));
  }, { appearance: profile.appearance, theme, origin });
  await context.routeWebSocket("**/*", socket => socket.close());
  await context.route("**/*", async route => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin !== origin) return route.abort("blockedbyclient");
    if (!["GET", "HEAD"].includes(req.method())) {
      const key = `${req.method()} ${url.pathname.replace(/\b\d+\b/g, ":id")}`;
      report.blockedRequests[key] = (report.blockedRequests[key] ?? 0) + 1;
      if (key === "PUT /api/settings/time_zone") return route.fulfill({ status: 200, json: null });
      return route.fulfill({ status: 403, json: { error: "Read-only UI audit" } });
    }
    // Fetch here so redirects cannot bypass the origin filter. This also lets
    // the browser see a different appearance without saving account settings.
    let response;
    try {
      response = await route.fetch({ maxRedirects: 0, timeout: 15000 });
      if (response.status() >= 300 && response.status() < 400) {
        await route.abort("blockedbyclient");
      } else if (url.pathname === "/api/bootstrap" && response.ok()) {
        const bootstrap = await response.json();
        bootstrap.settings = { ...bootstrap.settings, appearance: profile.appearance, theme };
        const headers = response.headers();
        delete headers["content-encoding"];
        delete headers["content-length"];
        await route.fulfill({ response, headers, json: bootstrap });
      } else {
        await route.fulfill({ response });
      }
    } catch {
      await route.abort("failed").catch(() => {});
    } finally {
      await response?.dispose().catch(() => {});
    }
  });
  return context;
}

function entry(profile, state) {
  return {
    id: state.id, profile: profile.id, label: state.label, route: state.route, status: "skipped",
    reason: state.skip ?? "Run interrupted before capture.", screenshots: [], scrollRegions: [],
    manualReview: "Pending",
  };
}

async function visit(page, profile, state, result, directory) {
  if (state.skip) return;
  let phase = "opening the state";
  try {
    // Hash navigation leaves global dialogs and dashboard edit mode mounted.
    // Start each capture with a fresh document.
    await page.goto("about:blank");
    await page.goto(`/${state.route}`, { waitUntil: "load", timeout: 20000 });
    if (state.id === signIn.id) {
      await page.getByRole("button", { name: /^sign in$/i }).waitFor();
    } else {
      await page.locator("main.jb-content").waitFor();
      await page.locator("main.jb-content .ant-spin-spinning, main.jb-content [aria-label='Loading the day']").first().waitFor({ state: "hidden", timeout: 10000 });
    }
    await page.evaluate(() => document.fonts.ready);
    const rendered = await page.locator("html").evaluate(root => ({
      mode: root.dataset.ui, density: root.dataset.density,
      fontSize: root.style.getPropertyValue("--jb-font-size"),
      coarse: matchMedia("(pointer: coarse)").matches,
    }));
    if (rendered.mode !== profile.appearance.mode || rendered.density !== profile.appearance.density ||
        (rendered.mode === "compact" && rendered.fontSize !== `${profile.appearance.fontSize}px`) ||
        rendered.coarse !== profile.device.hasTouch) throw new Error("Requested appearance or pointer mode was not applied.");
    phase = "opening the overlay";
    const reason = await state.action?.(page);
    if (reason) {
      result.reason = reason;
      return;
    }
    if (state.route && new URL(page.url()).hash !== state.route) throw new Error("The screen redirected.");
    phase = "capturing screenshots";
    await captureState(page, directory, result);
    phase = "running automated accessibility checks";
    result.accessibility = await checkAccessibility(page);
    result.status = "captured";
    delete result.reason;
  } catch (error) {
    result.status = "failed";
    const detail = error.name === "TimeoutError" ? "timed out" : "failed";
    result.reason = `${phase[0].toUpperCase()}${phase.slice(1)} ${detail}.`;
  }
}

async function run() {
  const origin = targetOrigin();
  const directory = path.join(repo, "tools", "ui-audits", new Date().toISOString().replace(/[:.]/g, "-"));
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const report = {
    origin, started: new Date().toISOString(), mode: options.quick ? "quick" : "full", axeTags: tags,
    states: [], blockedRequests: {},
    coverageGaps: [
      "Web Chromium only. Native Android and other browsers require separate checks.",
      "Full route coverage uses Classic Dark and Compact Terminal. Other Compact styles sample the dashboard. Other Classic palettes and changing the operating system appearance require separate checks.",
      "Includes existing test-account content and representative overlays. Other records, chart variants and widgets, nested form states, empty-data combinations, first-run setup, error states, and saved interactions require separate checks.",
      "Independent horizontal and vertical pane scrolls are sampled at up to eight offsets on each axis. Combined positions and content whose size changes while scrolling can require additional checks.",
      "Usability, keyboard navigation and focus order, touch spacing and target exceptions, reflow, and assistive-technology behavior need human verification.",
      ...(options.quick ? ["Quick mode samples desktop sign-in, dashboard, Appearance and Quick capture only."] : []),
    ],
  };
  let client;
  let browser;
  let signedIn = false;
  let phase = "starting the browser";
  try {
    browser = await chromium.launch();
    phase = "reading test credentials";
    const login = await credentials();
    phase = "discovering the test account";
    client = await request.newContext({ baseURL: origin, timeout: 15000, maxRedirects: 0 });
    const health = await getJson(client, "/api/health");
    report.version = health.version;
    const response = await client.post("/api/auth/login", { data: login });
    if (!response.ok()) throw new Error(`Test sign-in returned ${response.status()}.`);
    signedIn = true;
    const { user } = await response.json();
    const [boot, dashboards, sections, session] = await Promise.all([
      getJson(client, "/api/bootstrap"),
      getJson(client, "/api/dashboards"),
      readFile(path.join(repo, "web", "src", "admin", "settingsIndex.ts"), "utf8"),
      client.storageState(),
    ]);
    const keys = [...new Set([...sections.matchAll(/\bsection: "([a-z-]+)"/g)].map(match => match[1]))];
    if (!keys.length) throw new Error("No Settings sections could be discovered.");
    const discovered = inventory(boot, dashboards, user, keys);
    report.profiles = profiles().map(profile => ({ ...profile, theme: "Classic Dark" }));
    const batches = profiles().map(profile => {
      const planned = statesFor(profile, discovered, options.quick);
      const captures = profile.scope === "full" && planned.length ? [signIn, ...planned] : planned;
      return { profile, captures: captures.map(state => ({ state, result: entry(profile, state) })) };
    }).filter(batch => batch.captures.length);
    report.states = batches.flatMap(batch => batch.captures.map(capture => capture.result));
    let completed = 0;
    phase = "capturing test states";
    for (const { profile, captures } of batches) {
      const context = await newContext(browser, origin, profile, report);
      try {
        const page = await context.newPage();
        page.setDefaultTimeout(4500);
        if (captures[0].state === signIn) {
          await visit(page, profile, signIn, captures[0].result, directory);
          completed++;
        }
        await context.addCookies(session.cookies);
        for (const { state, result } of captures) {
          if (state === signIn) continue;
          await visit(page, profile, state, result, directory);
          completed++;
          if (completed % 10 === 0) console.log(`Processed ${completed} of ${report.states.length} planned states.`);
        }
      } finally {
        await context.close();
      }
    }
    phase = "checking server preferences";
    const after = await getJson(client, "/api/bootstrap");
    report.savedAppearanceUnchanged = JSON.stringify(boot.settings.appearance) === JSON.stringify(after.settings.appearance)
      && JSON.stringify(boot.settings.theme) === JSON.stringify(after.settings.theme)
      && boot.settings.time_zone === after.settings.time_zone;
    if (!report.savedAppearanceUnchanged) throw new Error("Saved appearance, theme, or time zone changed during the audit.");
  } catch (error) {
    const safeMessage = ["reading test credentials", "checking server preferences", "discovering the test account"].includes(phase)
      && /^(Test credentials are missing|Set both test credential|Test sign-in returned \d+|Discovery request \/api\/\w+ returned \d+|Saved appearance|No Settings sections)/.test(error.message);
    report.error = safeMessage ? error.message : `The audit stopped while ${phase}.`;
    if (phase === "starting the browser") report.error += " Check that Playwright Chromium is installed.";
    console.error(report.error);
    process.exitCode = 1;
  } finally {
    if (signedIn) {
      const logout = await client.post("/api/auth/logout").catch(() => null);
      report.testSessionClosed = logout?.ok() ?? false;
    }
    await Promise.allSettled([client?.dispose(), browser?.close()]);
    report.finished = new Date().toISOString();
    await writeReport(directory, report);
    const { captured, skipped, failed, screenshots, axeViolationNodesByImpact } = report.summary;
    console.log(`Captured ${captured} states and ${screenshots} screenshots. Skipped ${skipped}. Failed ${failed}.`);
    console.log(directory);
    if (!captured || failed > 0 || (options["fail-on-a11y"] && Object.values(axeViolationNodesByImpact).some(Boolean))) process.exitCode = 1;
  }
}
