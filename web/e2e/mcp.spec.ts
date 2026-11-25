import { test, expect, type Page } from "@playwright/test";

const user = process.env.JB_E2E_USER;
const pass = process.env.JB_E2E_PASS;
test.skip(!process.env.JB_E2E_URL || !user || !pass, "set JB_E2E_URL, JB_E2E_USER and JB_E2E_PASS");

// This journey briefly places a bearer secret in an input. Keep traces,
// screenshots and videos off so a failed run cannot save that value.
test.use({ trace: "off", screenshot: "off", video: "off" });

async function signIn(page: Page) {
  await page.goto("/");
  await page.getByLabel(/user/i).fill(user!);
  await page.getByLabel(/password/i).fill(pass!);
  await page.getByRole("button", { name: /sign in/i }).click();
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
}

const initialize = {
  jsonrpc: "2.0",
  id: 1,
  method: "initialize",
  params: {
    protocolVersion: "2025-03-26",
    capabilities: {},
    clientInfo: { name: "Reskon Playwright journey", version: "1.0" },
  },
};

test("MCP token is shown once, authenticates, reloads safely and can be revoked", async ({ page, request }) => {
  await signIn(page);
  await page.goto("/#/settings/mcp");

  const endpoint = page.getByRole("textbox", { name: "MCP server address" });
  await expect(endpoint).toHaveValue(`${new URL(process.env.JB_E2E_URL!).origin}/mcp`);
  await expect(page.getByText(/authorization header to/)).toContainText("Bearer");
  await expect(page.getByText(/Streamable HTTP/).first()).toBeVisible();

  const name = `Playwright MCP ${Date.now()}`;
  let tokenID: number | undefined;
  let secret = "";
  try {
    await page.getByPlaceholder("For example, Desktop assistant").fill(name);
    const created = page.waitForResponse((response) => response.url().endsWith("/api/mcp/tokens") && response.request().method() === "POST");
    await page.getByRole("button", { name: "Create token" }).click();
    const createdResponse = await created;
    const createdData = await createdResponse.json() as { id?: number };
    tokenID = createdData.id;
    expect(createdResponse.ok()).toBe(true);

    const secretInput = page.getByRole("textbox", { name: "New access token" });
    await expect(secretInput).toBeVisible();
    secret = await secretInput.inputValue();
    // Only report the format check result if it fails, never the credential value.
    expect(secret.startsWith("reskon_mcp_") && secret.length > "reskon_mcp_".length).toBe(true);
    await expect(page.getByText("Copy this token now. It will not be shown again.")).toBeVisible();
    await expect(page.getByText(name, { exact: true })).toBeVisible();

    const listed = await page.request.get("/api/mcp/tokens");
    expect(listed.ok()).toBe(true);
    const entries = await listed.json() as { id: number; name: string }[];
    expect(entries.some((item) => item.id === tokenID && item.name === name)).toBe(true);

    // An initialize call over Streamable HTTP proves the new token is accepted.
    const accepted = await request.post("/mcp", {
      headers: { Authorization: `Bearer ${secret}`, Accept: "application/json, text/event-stream" },
      data: initialize,
    });
    expect(accepted.status()).toBe(200);

    await page.getByRole("button", { name: "I copied it" }).click();
    await expect(page.getByRole("textbox", { name: "New access token" })).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole("textbox", { name: "MCP server address" })).toHaveValue(`${new URL(process.env.JB_E2E_URL!).origin}/mcp`);
    await expect(page.getByText(name, { exact: true })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "New access token" })).toHaveCount(0);
    const fullSecretIsInPage = await page.locator("body").evaluate((body, value) => body.textContent?.includes(value) ?? false, secret);
    expect(fullSecretIsInPage).toBe(false);

    await page.getByRole("button", { name: `Revoke ${name}` }).click();
    await page.getByRole("button", { name: "Revoke", exact: true }).click();
    await expect(page.getByText(name, { exact: true })).toHaveCount(0);

    const revoked = await request.post("/mcp", {
      headers: { Authorization: `Bearer ${secret}`, Accept: "application/json, text/event-stream" },
      data: { ...initialize, id: 2 },
    });
    expect(revoked.status()).toBe(401);

    const afterRevoke = await page.request.get("/api/mcp/tokens");
    expect(afterRevoke.ok()).toBe(true);
    expect((await afterRevoke.json() as { id: number }[]).some((item) => item.id === tokenID)).toBe(false);
  } finally {
    // In case an assertion fails midway, remove only this uniquely named token.
    if (tokenID === undefined) {
      const current = await page.request.get("/api/mcp/tokens").catch(() => undefined);
      if (current?.ok()) {
        const entries = await current.json().catch(() => []) as { id: number; name: string }[];
        tokenID = entries.find((item) => item.name === name)?.id;
      }
    }
    if (tokenID !== undefined) await page.request.delete(`/api/mcp/tokens/${tokenID}`).catch(() => undefined);
  }
});
