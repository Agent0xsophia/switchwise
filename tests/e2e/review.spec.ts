import { test, expect, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";

const reviewDir = resolve("docs/review/v3");
const viewports = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "laptop", width: 1366, height: 768 },
  { name: "mobile", width: 390, height: 844 },
] as const;

async function revealAll(page: Page) {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < height; y += 600) {
    await page.evaluate(value => window.scrollTo(0, value), y);
    await page.waitForTimeout(30);
  }
  await page.waitForTimeout(350);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(100);
}

test.beforeAll(() => { mkdirSync(reviewDir, { recursive: true }); });

for (const theme of ["dark", "light"] as const) {
  for (const viewport of viewports) {
    test(`review ${theme} ${viewport.name}`, async ({ page }) => {
      test.setTimeout(60000);
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.emulateMedia({ colorScheme: theme });
      await page.addInitScript(value => localStorage.setItem("switchwise-theme", value), theme);
      await page.route(/\/api\/plan$/, route => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ planId: "review-local" }) }));
      await page.route(/\/api\/plan\/[^/]+\/stream/, route => route.fulfill({ status: 200, contentType: "text/event-stream", body: "event: fallback\ndata: {\"reason\":\"Review capture only; no generated-reading service was contacted\"}\n\n" }));
      const noOverflow = async () => expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
      const capture = async (screen: string, full = false) => {
        await page.screenshot({ path: resolve(reviewDir, `${theme}-${viewport.name}-${screen}${full ? "-full" : ""}.png`), fullPage: full });
      };
      await page.goto("/");
      await expect(page.getByRole("heading", { name: /Know what your power really costs/i })).toBeVisible();
      await page.waitForTimeout(1200);
      await noOverflow();
      await capture("landing-top");
      await revealAll(page);
      await noOverflow();
      await capture("landing", true);
      await page.getByRole("button", { name: "Plan my power month" }).first().click();
      await expect(page.getByRole("heading", { name: "Where does power arrive?", exact: true })).toBeVisible();
      await noOverflow();
      await expect(page.locator("#custom-name")).toBeVisible();
      await capture("calc");
      await capture("calc", true);
      await page.getByRole("button", { name: /See my plan/ }).click();
      await expect(page.getByText("Unavailable", { exact: true })).toBeVisible();
      await revealAll(page);
      await noOverflow();
      await capture("plan");
      await capture("plan", true);
      await page.goto("/learn");
      await expect(page.getByRole("heading", { name: "Power cost notes for Nigeria.", exact: true })).toBeVisible();
      await noOverflow();
      await revealAll(page);
      await capture("blog");
    });
  }
}
