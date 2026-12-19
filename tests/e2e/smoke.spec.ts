import { test, expect, type Page } from "@playwright/test";
async function mockPlanService(page: Page) {
  await page.route(/\/api\/plan$/, route => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ planId: "e2e-local" }) }));
  await page.route(/\/api\/plan\/[^/]+\/stream/, route => route.fulfill({
    status: 200,
    contentType: "text/event-stream",
    body: "event: fallback\ndata: {\"reason\":\"E2E local mock: generation service not used\"}\n\n",
  }));
}
async function openCalc(page: Page) { await page.getByRole("button", { name: "Plan my power month" }).first().click(); }
async function build(page: Page) { await page.getByRole("button", { name: /See my plan/ }).click(); }

test("a user plans, explores, adds a load, copies, and reloads a saved power plan", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: "http://127.0.0.1:5173" });
  await mockPlanService(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Know what your power really costs/i })).toBeVisible();
  await expect(page.locator("[data-demo-mode=\"true\"]")).toBeVisible();
  await expect(page.locator(".hero-panel")).toBeVisible();
  await expect(page.locator(".hero-photo")).toHaveCount(0);
  await expect(page.locator(".prices")).toContainText("Diesel, per litre");
  await expect(page.getByRole("link", { name: /Why your generator costs more/ })).toBeVisible();
  await openCalc(page);
  await expect(page.getByRole("heading", { name: "Plan your power month", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Where does power arrive?", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Your backup power", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "What runs when the light goes?", exact: true })).toBeVisible();
  await page.getByRole("combobox", { name: "Fuel type", exact: true }).selectOption("diesel");
  await expect(page.locator("#pump-price")).toHaveValue("1468");
  await expect(page.locator(".calc")).not.toContainText("DailyFuels");
  await expect(page.getByText("national reference, not station price", { exact: true })).toBeVisible();
  await page.locator("#custom-name").fill("E2E soldering iron");
  await page.locator("#custom-watts").fill("1500");
  await page.locator("#custom-hours").fill("1");
  await page.getByRole("button", { name: "Add custom appliance +", exact: true }).click();
  await expect(page.getByText("E2E soldering iron", { exact: true })).toBeVisible();
  await build(page);
  await expect(page.getByRole("heading", { name: /Amaka.*power month/i })).toBeVisible();
  await expect(page.getByText("Unavailable", { exact: true })).toBeVisible();
  await expect(page.getByText(/E2E local mock/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Four ways to look at next month", exact: true })).toBeVisible();
  await expect(page.locator(".cmp tbody tr")).toHaveCount(4);
  await expect(page.locator(".cmp tr.rec")).toHaveCount(1);
  const recNameWidth = await page.locator(".cmp tr.rec th").evaluate(element => element.getBoundingClientRect().width);
  expect(recNameWidth).toBeGreaterThan(200);
  const fuelSlider = page.locator("#fuel-sensitivity");
  await fuelSlider.fill("20");
  await expect(page.locator(".fuel-control output")).toContainText("+20%");
  await fuelSlider.fill("0");
  await page.getByText("Sources", { exact: true }).click();
  await expect(page.getByText("national reference, not station price", { exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: "Copy summary", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "Plan summary copied" })).toBeVisible();
  const summary = await page.evaluate(() => navigator.clipboard.readText());
  expect(summary).toContain("E2E soldering iron");
  expect(summary).not.toContain("DailyFuels");
  expect(summary).toContain("national reference, not station price");
  expect(summary).toContain("Reference inputs disclaimer");
  await page.getByRole("button", { name: "Save plan", exact: true }).click();
  await expect(page.getByRole("button", { name: "Load Amaka", exact: true })).toBeVisible();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("switchwise-plans") || "[]"));
  expect(saved).toHaveLength(1);
  expect(saved[0].input.generator.fuel).toBe("diesel");
  expect(saved[0].input.appliances.some((item: { name: string }) => item.name === "E2E soldering iron")).toBe(true);
  expect(Number.isNaN(Date.parse(saved[0].savedAt))).toBe(false);
  await page.getByRole("button", { name: "Adjust answers", exact: true }).click();
  await expect(page.getByText("E2E soldering iron", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: /Know what your power really costs/i })).toBeVisible();
  await openCalc(page);
  await page.getByRole("button", { name: "Load Amaka", exact: true }).click();
  await expect(page.getByText("E2E soldering iron", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Home", exact: true })).toHaveCount(0);
  await page.getByRole("link", { name: "Switchwise home" }).click();
  await expect(page.getByRole("heading", { name: /Know what your power really costs/i })).toBeVisible();
});

test("blog deep links survive reload and browser Back restores the landing", async ({ page }) => {
  await mockPlanService(page);
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/learn/band-a-to-band-e");
  await expect(page.getByRole("heading", { name: "Band A to Band E, in plain words", exact: true, level: 1 })).toBeVisible();
  await expect(page.locator(".band-table")).toContainText("Band A");
  await page.reload();
  await expect(page.locator(".band-table")).toBeVisible();
  await page.getByRole("link", { name: "All guides" }).click();
  await expect(page.getByRole("heading", { name: "Power cost notes for Nigeria.", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: /Inverter or generator/ })).toBeVisible();
  await page.goto("/learn/sample-plan");
  await expect(page.getByText("Synthetic household", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: /Do this for my house/ }).click();
  await expect(page.getByRole("heading", { name: "Plan your power month", exact: true })).toBeVisible();
  await page.goBack();
  await expect(page.getByText("Synthetic household", { exact: true })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("heading", { name: "Power cost notes for Nigeria.", exact: true })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("heading", { name: "Band A to Band E, in plain words", exact: true, level: 1 })).toBeVisible();
  await page.getByRole("link", { name: "Switchwise home" }).click();
  await expect(page.getByRole("heading", { name: /Know what your power really costs/i })).toBeVisible();
  const heroPanel = await page.locator(".hero-panel").boundingBox();
  expect(heroPanel!.y + heroPanel!.height).toBeLessThan(768);
  await expect(page.locator(".hero-photo")).toHaveCount(0);
  expect(await page.locator(".hero h1").evaluate(element => parseFloat(getComputedStyle(element).fontSize))).toBeLessThan(52);
});

test("the sample action opens a filled Amaka plan form and theme choice persists", async ({ page }) => {
  await mockPlanService(page);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await page.getByRole("button", { name: "See a sample plan", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Plan your power month", exact: true })).toBeVisible();
  await expect(page.getByLabel("Your name", { exact: true })).toHaveValue("Amaka");
  await expect(page.locator("#pump-price")).toHaveValue("1094");
  const themeButton = page.getByRole("button", { name: "Switch to day mode", exact: true });
  await themeButton.click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.getByRole("button", { name: "Switch to night mode", exact: true })).toBeVisible();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  expect(await page.evaluate(() => localStorage.getItem("switchwise-theme"))).toBe("light");
  const nav = page.getByRole("navigation", { name: "Main navigation" });
  await nav.getByRole("link", { name: "How it works", exact: true }).click();
  await expect(page.getByRole("heading", { name: "How it works", exact: true, level: 1 })).toBeVisible();
});

test("the plan form shows inline validation and does not build an invalid plan", async ({ page }) => {
  await mockPlanService(page);
  await page.goto("/");
  await openCalc(page);
  await page.getByLabel("Your name", { exact: true }).fill("");
  await build(page);
  await expect(page.locator("#error-household-name")).toBeVisible();
  await expect(page.getByLabel("Your name", { exact: true })).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("#calc-errors")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Plan your power month", exact: true })).toBeVisible();
  await expect(page.locator(".monthly-total")).toHaveCount(0);
});
