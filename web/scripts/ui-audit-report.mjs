import { writeFile } from "node:fs/promises";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";

export const tags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const maxChunks = 8;

export async function checkAccessibility(page) {
  const { violations, incomplete, passes, inapplicable, testEngine } = await new AxeBuilder({ page }).withTags(tags).analyze();
  const findings = rules => rules.map(rule => ({
    rule: rule.id, impact: rule.impact, description: rule.description, help: rule.help, helpUrl: rule.helpUrl,
    standards: rule.tags.filter(tag => tag.startsWith("wcag")),
    nodes: rule.nodes.map(({ target, impact, failureSummary }) => ({ target, impact, failureSummary })),
  }));
  return {
    engine: testEngine, violations: findings(violations), needsReview: findings(incomplete),
    rulesPassed: passes.length, rulesInapplicable: inapplicable.length,
  };
}

async function capture(page, directory, state, suffix, fullPage = false) {
  const name = `${state.profile}-${state.id}${suffix}.png`;
  await page.screenshot({
    path: path.join(directory, name), fullPage, animations: "disabled", timeout: 10000,
    mask: [page.locator('input[type="password"][value]:not([value=""]), input[name*="token" i], input[name*="secret" i], input[id*="api-key" i]')],
  });
  state.screenshots.push(name);
}

function scrollInformation(element) {
  const { overflowX, overflowY, position } = getComputedStyle(element);
  const permitsScroll = overflow => ["auto", "scroll", "overlay"].includes(overflow);
  const maxX = permitsScroll(overflowX) ? element.scrollWidth - element.clientWidth : 0;
  const maxY = permitsScroll(overflowY) ? element.scrollHeight - element.clientHeight : 0;
  const label = [element.tagName.toLowerCase(), element.id ? `#${element.id}` : "", ...Array.from(element.classList).slice(0, 3).map(name => `.${name}`)].join("");
  return { maxX, maxY, width: element.clientWidth, height: element.clientHeight, left: element.scrollLeft, top: element.scrollTop, label, position };
}

const offsets = (max, length) => {
  const stride = Math.max(Math.floor(length * 0.85), 1);
  const count = Math.ceil(max / stride);
  return {
    offsets: Array.from({ length: Math.min(count, maxChunks) }, (_, index) => Math.min(max, (index + 1) * stride)),
    omitted: Math.max(count - maxChunks, 0),
  };
};

export async function captureState(page, directory, state) {
  state.reflow = await page.evaluate(() => ({
    viewportCssPixels: document.documentElement.clientWidth,
    documentScrollWidth: document.documentElement.scrollWidth,
    windowInnerWidth: window.innerWidth,
  }));
  await capture(page, directory, state, "", true);
  const candidates = await page.locator("body *").evaluateAll(elements => elements.flatMap((element, index) => {
    if (!(element instanceof HTMLElement) || element.clientWidth < 4 || element.clientHeight < 4) return [];
    const style = getComputedStyle(element);
    if (style.visibility !== "visible" || !element.getClientRects().length) return [];
    const canScroll = overflow => ["auto", "scroll", "overlay"].includes(overflow);
    return (canScroll(style.overflowX) && element.scrollWidth > element.clientWidth + 2)
      || (canScroll(style.overflowY) && element.scrollHeight > element.clientHeight + 2) ? [index] : [];
  }));
  // Use element handles so virtualization or scroll listeners cannot silently
  // make later screenshots operate on a different element at the same index.
  const elements = await page.locator("body *").elementHandles();
  const regions = [];
  try {
    for (const index of candidates) {
      const handle = elements[index];
      if (handle) regions.push({ handle, info: await handle.evaluate(scrollInformation) });
    }
    for (const [index, { handle, info }] of regions.entries()) {
      const { offsets: horizontal, omitted: omittedHorizontal } = offsets(info.maxX, info.width);
      const { offsets: vertical, omitted: omittedVertical } = offsets(info.maxY, info.height);
      const region = {
        label: info.label, horizontalOverflow: info.maxX, verticalOverflow: info.maxY,
        omittedHorizontal, omittedVertical, combinedOffsetsUnsampled: info.maxX > 2 && info.maxY > 2, screenshots: [],
      };
      state.scrollRegions.push(region);
      await handle.evaluate(element => element.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" }));
      for (const [axis, positions] of [["top", vertical], ["left", horizontal]]) {
        for (const [chunk, offset] of [0, ...positions].entries()) {
          // A pane can be outside the viewport at its initial position, such
          // as a board column to the right. Capture its start once exposed.
          if (chunk === 0 && axis === "left") continue;
          const actual = await handle.evaluate((element, { axis, offset }) => {
            element.scrollTo({ [axis]: offset, behavior: "instant" });
            return { top: element.scrollTop, left: element.scrollLeft };
          }, { axis, offset });
          await capture(page, directory, state, `-pane-${index + 1}-${axis}-${chunk}`);
          region.screenshots.push({ file: state.screenshots.at(-1), ...actual });
        }
        await handle.evaluate((element, { top, left }) => element.scrollTo({ top, left, behavior: "instant" }), info);
      }
      for (const previous of regions) {
        await previous.handle.evaluate((element, { top, left }) => {
          if (element.scrollTop !== top || element.scrollLeft !== left) element.scrollTo({ top, left, behavior: "instant" });
        }, previous.info);
      }
    }
  } finally {
    await Promise.allSettled(elements.map(element => element.dispose()));
  }
}

const encode = value => String(value ?? "").replace(/[&<>"']/g, character => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[character]);

function findingList(findings) {
  return findings.map(finding => `<li><a href="${encode(finding.helpUrl)}">${encode(finding.rule)}</a>
    — ${encode(finding.impact || "unrated")}. ${encode(finding.help)}
    <ul>${finding.nodes.map(node => `<li><code>${encode(JSON.stringify(node.target))}</code> ${encode(node.failureSummary)}</li>`).join("")}</ul></li>`).join("");
}

export async function writeReport(directory, report) {
  const states = report.states;
  const status = { captured: 0, skipped: 0, failed: 0 };
  const impact = { critical: 0, serious: 0, moderate: 0, minor: 0, unrated: 0 };
  const ruleIds = new Set();
  let needsReview = 0;
  for (const state of states) {
    status[state.status]++;
    for (const finding of state.accessibility?.violations ?? []) {
      impact[finding.impact ?? "unrated"] += finding.nodes.length;
      ruleIds.add(finding.rule);
    }
    needsReview += state.accessibility?.needsReview.length ?? 0;
  }
  report.summary = {
    planned: states.length, ...status, screenshots: states.reduce((total, state) => total + state.screenshots.length, 0),
    axeViolationNodesByImpact: impact, axeUniqueViolationRuleIds: [...ruleIds].sort(), axeRulesNeedingReview: needsReview,
  };
  await writeFile(path.join(directory, "report.json"), JSON.stringify(report, null, 2));
  const gallery = states.map(state => `<section><h2>${encode(state.label)}</h2>
    <p>${encode(state.profile)} · ${encode(state.status)} · ${encode(state.reason)}</p>
    ${state.screenshots.map(file => `<a href="${encode(file)}"><img loading="lazy" src="${encode(file)}" alt="${encode(file)}"></a>`).join("")}
    ${state.scrollRegions.some(region => region.omittedHorizontal || region.omittedVertical) ? "<p>Some overflow remains beyond the capture limit. See the scroll region entries in the report.</p>" : ""}
    ${state.accessibility ? `<details><summary>Automated results</summary><ul>${findingList(state.accessibility.violations)}</ul>
    <h3>Needs manual review</h3><ul>${findingList(state.accessibility.needsReview)}</ul></details>` : ""}</section>`).join("");
  await writeFile(path.join(directory, "index.html"), `<!doctype html><html lang="en"><meta charset="UTF-8">
    <meta name="viewport" content="width=device-width,initial-scale=1"><title>Reskon UI audit</title>
    <style>body{font:16px system-ui;max-width:1040px;margin:2rem auto;padding:0 1rem}section{border-top:1px solid #aaa;padding:1rem 0}
    img{max-width:min(100%,265px);max-height:185px;margin:.3rem;vertical-align:top}code{overflow-wrap:anywhere}</style>
    <h1>Reskon UI audit</h1><p>${status.captured} of ${states.length} planned states captured.
    ${status.skipped} skipped and ${status.failed} failed.</p>
    <p>Axe counts describe occurrences across captured states. The same component can appear in multiple states.
    Automated findings require verification. Usability and accessibility conformance need manual review.</p>
    ${report.error ? `<p>${encode(report.error)}</p>` : ""}<h2>Coverage gaps</h2>
    <ul>${report.coverageGaps.map(gap => `<li>${encode(gap)}</li>`).join("")}</ul>
    <p><a href="report.json">Detailed results and screenshot inventory</a></p>${gallery}</html>`);
}
