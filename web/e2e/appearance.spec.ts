import { test, expect, type Page } from "@playwright/test";
import path from "node:path";

const user = process.env.JB_E2E_USER;
const pass = process.env.JB_E2E_PASS;
test.skip(!process.env.JB_E2E_URL || !user || !pass, "requires a disposable test server and account");
test.use({ trace: "off", screenshot: "off", video: "off", viewport: { width: 1600, height: 1000 } });

async function saveByClick(page: Page, key: string, click: () => Promise<unknown>) {
  const saved = page.waitForResponse(response => response.url().endsWith(`/api/settings/${key}`) && response.request().method() === "PUT", { timeout: 15_000 });
  await click();
  expect((await saved).status()).toBe(200);
  await expect(page.getByRole("radio", { name: "Classic", exact: true })).toBeEnabled();
}

test("Classic and five Compact styles keep independent choices and the saved dashboard layout", async ({ page, browser }) => {
  test.setTimeout(120_000);
  await page.goto("/");
  await page.getByLabel(/user/i).fill(user!);
  await page.getByLabel(/password/i).fill(pass!);
  await page.getByRole("button", { name: /sign in/i }).click();
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
  const boot = await (await page.request.get("/api/bootstrap")).json();
  const before = await (await page.request.get("/api/dashboards")).json();
  try {
    await page.goto("/#/settings/appearance");
    if ((await page.locator("html").getAttribute("data-ui")) === "compact") {
      await saveByClick(page, "appearance", () => page.getByRole("radio", { name: "Classic", exact: true }).locator("..").click());
    }
    await saveByClick(page, "theme", () => page.getByRole("button", { name: "Use the Light theme", exact: true }).click());
    await saveByClick(page, "appearance", () => page.getByRole("radio", { name: "Compact beta", exact: true }).locator("..").click());
    await expect(page.locator("html")).toHaveAttribute("data-ui", "compact");
    await expect(page.getByRole("button", { name: /Upload theme$/ })).toHaveCount(0);
    for (const name of ["Terminal", "Quiet", "Precision", "Warm", "Daylight"]) {
      await saveByClick(page, "appearance", () => page.getByRole("button", { name: `Use the ${name} theme`, exact: true }).click());
      await expect(page.getByRole("button", { name: `Use the ${name} theme`, exact: true })).toHaveAttribute("aria-pressed", "true");
      await expect.poll(async () => (await (await page.request.get("/api/bootstrap")).json()).settings.appearance.style).toBe(name.toLowerCase());
    }
    await saveByClick(page, "appearance", () => page.getByRole("radio", { name: "Dense", exact: true }).locator("..").click());
    await saveByClick(page, "appearance", () => page.getByRole("radio", { name: "16", exact: true }).locator("..").click());
    await page.reload();
    await expect(page.getByRole("button", { name: "Use the Daylight theme", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("radio", { name: "Dense", exact: true })).toBeChecked();
    await expect(page.getByRole("radio", { name: "16", exact: true })).toBeChecked();
    await saveByClick(page, "appearance", () => page.getByRole("radio", { name: "Classic", exact: true }).locator("..").click());
    await expect(page.getByRole("button", { name: "Use the Light theme", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("button", { name: /Upload theme$/ })).toBeVisible();
    await saveByClick(page, "appearance", () => page.getByRole("radio", { name: "Compact beta", exact: true }).locator("..").click());
    await expect(page.getByRole("button", { name: "Use the Daylight theme", exact: true })).toHaveAttribute("aria-pressed", "true");
    await saveByClick(page, "appearance", () => page.getByRole("button", { name: "Use the Terminal theme", exact: true }).click());
    await page.goto("/#/dashboard");
    await expect(page.locator(".jb-card").first()).toBeVisible();
    const card = page.locator(".jb-card").first();
    await expect(card).toHaveCSS("border-top-width", "0px");
    await expect(card).toHaveCSS("border-left-width", "0px");
    await expect(card).toHaveCSS("border-bottom-width", "1px");
    await expect(card).toHaveCSS("box-shadow", "none");
    await page.screenshot({ path: path.resolve("../tools/mockups/implemented-terminal.png"), fullPage: true });
    await page.locator('.jb-card-wrap .jb-sortable[role="button"]').first().focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.locator(".jb-task-panel .ant-modal-close").click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(card).toBeVisible();
    await page.screenshot({ path: path.resolve("../tools/mockups/implemented-terminal-narrow.png"), fullPage: true });
    const touch = await browser.newContext({ storageState: await page.context().storageState(), viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    try {
      const touchPage = await touch.newPage();
      await touchPage.goto("/#/dashboard");
      await expect(touchPage.locator("html")).toHaveAttribute("data-ui", "compact");
      expect(await touchPage.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
      const touchCard = touchPage.locator('.jb-card-wrap .jb-sortable[role="button"]').first();
      await expect(touchCard).toBeVisible();
      expect((await touchCard.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      await expect(touchPage.locator(".jb-card").first()).toHaveCSS("border-top-width", "0px");
      const rail = touchPage.locator(".jb-rail-btn:visible").first();
      if (await rail.count()) {
        expect((await rail.boundingBox())!.width).toBeGreaterThanOrEqual(44);
        expect((await rail.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      }
      await touchPage.screenshot({ path: path.resolve("../tools/mockups/implemented-terminal-touch.png"), fullPage: true });
    } finally {
      await touch.close();
    }
    const after = await (await page.request.get("/api/dashboards")).json();
    expect(after).toEqual(before);
  } finally {
    expect((await page.request.put("/api/settings/appearance", { data: boot.settings.appearance ?? null })).status()).toBe(200);
    expect((await page.request.put("/api/settings/theme", { data: boot.settings.theme ?? null })).status()).toBe(200);
  }
});
