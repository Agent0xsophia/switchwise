import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { learnPages } from "../../apps/web/src/Learn";

const reviewDir = resolve("docs/review/v3");
test.beforeAll(() => { mkdirSync(reviewDir, { recursive: true }); });

async function audit(page: Page, name: string, findings: unknown[]) {
  const report = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  writeFileSync(resolve(reviewDir, `accessibility-${name}.json`), JSON.stringify(report, null, 2) + "\n");
  findings.push(...report.violations.map(item => ({ screen: name, id: item.id, impact: item.impact, help: item.help, nodes: item.nodes.map(node => ({ html: node.html, summary: node.failureSummary })) })));
}

for (const theme of ["dark", "light"] as const) {
  for (const viewport of [{ name: "desktop", width: 1440, height: 900 }, { name: "mobile", width: 390, height: 844 }] as const) {
    test(`WCAG AA ${theme} ${viewport.name}`, async ({ page }) => {
      test.setTimeout(60000);
      const findings: unknown[] = [];
      const name = `${theme}-${viewport.name}`;
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
      await page.addInitScript(value => localStorage.setItem("switchwise-theme", value), theme);
      await page.route(/\/api\/plan$/, route => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ planId: "axe-local" }) }));
      await page.route(/\/api\/plan\/[^/]+\/stream/, route => route.fulfill({ status: 200, contentType: "text/event-stream", body: "event: fallback\ndata: {\"reason\":\"Accessibility review only; generation service mocked\"}\n\n" }));
      await page.goto("/");
      await expect(page.getByRole("heading", { name: /Know what your power really costs/i })).toBeVisible();
      await audit(page, `${name}-landing`, findings);
      await page.getByRole("button", { name: "Plan my power month" }).first().click();
      await audit(page, `${name}-calc`, findings);
      await page.getByRole("button", { name: /See my plan/ }).click();
      await expect(page.getByText("Unavailable", { exact: true })).toBeVisible();
      await audit(page, `${name}-plan`, findings);
      await page.goto("/learn");
      await expect(page.getByRole("heading", { name: "Power cost notes for Nigeria.", exact: true })).toBeVisible();
      await audit(page, `${name}-blog`, findings);
      for (const article of learnPages) {
        await page.goto(`/learn/${article.slug}`);
        await expect(page.getByRole("heading", { name: article.title, exact: true, level: 1 })).toBeVisible();
        await audit(page, `${name}-learn-${article.slug}`, findings);
      }
      expect(findings, `Accessibility issues in ${name}`).toEqual([]);
    });
  }
}
