import { test, expect, type Page } from "@playwright/test";

/** The engine numbers come from the real server route (no model): we mock only the streamed Lang. */
async function mockStreams(page: Page, whatIfLang: string) {
  await page.route(/\/api\/plan$/, route => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ planId: "e2e-plan" }) }));
  await page.route(/\/api\/plan\/[^/]+\/stream/, route => route.fulfill({ status: 200, contentType: "text/event-stream", body: "event: fallback\ndata: {\"reason\":\"E2E mock\"}\n\n" }));
  // /api/whatif itself is NOT mocked: the real server recalculates both plans with the engine.
  await page.route(/\/api\/whatif\/[^/]+\/stream/, route => route.fulfill({
    status: 200, contentType: "text/event-stream",
    body: `event: token\ndata: ${JSON.stringify({ text: whatIfLang })}\n\nevent: done\ndata: {"source":"e2e"}\n\n`,
  }));
}

test("a tapped what-if recalculates with the engine and lets the user keep or undo it", async ({ page }) => {
  await mockStreams(page, `root = Stack("normal", [Card("What changes", "amber", [Text("E2E comparison", "normal")])])\n`);
  await page.goto("/");
  await page.getByRole("button", { name: /See a sample plan/ }).first().click();
  await page.getByRole("button", { name: /See my plan/ }).click();
  const section = page.locator("section.whatif");
  await expect(section).toBeVisible();
  const chip = page.getByRole("button", { name: "Fuel goes up 20%" });
  await expect(chip).toHaveAttribute("aria-pressed", "false");
  await chip.click();
  await expect(chip).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".whatif-panel")).toContainText("E2E comparison", { timeout: 20_000 });
  const native = page.locator(".whatif-native");
  await expect(native).toContainText("now", { timeout: 20_000 });
  await expect(native).toContainText("more a month");
  await page.getByRole("button", { name: "Undo, keep my plan" }).click();
  await expect(page.locator(".whatif-panel")).toHaveCount(0);
  await expect(page.locator("#fuel-sensitivity")).toHaveValue("0");
  await chip.click();
  await page.locator(".whatif-panel").waitFor();
  await page.getByRole("button", { name: "Keep this change" }).click();
  await expect(page.locator(".whatif-panel")).toHaveCount(0);
  await expect(page.locator(".total .row", { hasText: "Fuel" })).toContainText("₦1,313");
});

test("the Monid fuel-price check only applies a news price after a tap", async ({ page }) => {
  await mockStreams(page, "root = Stack(\"normal\", [])\n");
  await page.route(/\/api\/tools\/monid$/, route => route.fulfill({
    status: 200, contentType: "application/json",
    body: JSON.stringify({ status: "ok", query: "petrol price Lagos Nigeria this week", checkedAt: new Date().toISOString(), headlines: [{ title: "Petrol price falls in Lagos", url: "https://example.com/a", source: "example.com", publishedAt: "2026-12-14T00:00:00.000Z" }], priceMention: { priceKoboPerLitre: 113000, quote: "N1,130 per litre", title: "Petrol price falls in Lagos", url: "https://example.com/a", publishedAt: "2026-12-14T00:00:00.000Z" } }),
  }));
  await page.goto("/");
  await page.getByRole("button", { name: /See a sample plan/ }).first().click();
  await page.getByRole("button", { name: /See my plan/ }).click();
  const fuelRow = page.locator(".total .row", { hasText: "Fuel" });
  await expect(fuelRow).toContainText("₦1,094");
  await page.getByRole("button", { name: /Check petrol news/ }).click();
  await expect(page.locator(".ln-price")).toContainText("₦1,130");
  await expect(fuelRow).toContainText("₦1,094");
  await page.getByRole("button", { name: "Use ₦1,130 for my plan" }).click();
  await expect(fuelRow).toContainText("₦1,130");
  await expect(page.locator(".ln-applied")).toContainText("Done");
});
