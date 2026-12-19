const { chromium } = require("@playwright/test");
const out = "docs/screenshots/";
require("fs").mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const open = async (w, h, theme) => {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    const p = await ctx.newPage();
    await p.addInitScript(t => localStorage.setItem("switchwise-theme", t), theme);
    await p.goto("http://127.0.0.1:5173/");
    return p;
  };
  // landing dark
  let p = await open(1440, 900, "dark");
  await p.waitForTimeout(600);
  await p.screenshot({ path: out + "01-landing.png" });
  // form
  await p.getByRole("button", { name: /See a sample plan/ }).first().click();
  await p.waitForTimeout(300);
  await p.screenshot({ path: out + "02-form.png" });
  // plan
  await p.getByRole("button", { name: /See my plan/ }).click();
  await p.locator("section.whatif").waitFor({ timeout: 60000 });
  await p.waitForTimeout(9000);
  await p.screenshot({ path: out + "03-plan.png" });
  await p.locator("#your-reading").scrollIntoViewIfNeeded();
  await p.waitForTimeout(500);
  await p.screenshot({ path: out + "04-reading.png" });
  // what-if
  await p.getByRole("button", { name: "Fuel goes up 20%" }).click();
  await p.locator(".whatif-panel .openui-card").first().waitFor({ timeout: 45000 });
  await p.waitForTimeout(2500);
  await p.locator(".whatif-panel").screenshot({ path: out + "05-whatif.png" });
  // monid
  await p.getByRole("button", { name: /Check petrol news/ }).click();
  await p.locator(".ln-price, .ln-none, .ln-error").first().waitFor({ timeout: 30000 });
  await p.locator(".live-news").screenshot({ path: out + "06-fuel-check.png" });
  await p.context().close();
  // mobile
  p = await open(390, 844, "light");
  await p.waitForTimeout(500);
  await p.screenshot({ path: out + "07-mobile-landing.png" });
  await p.getByRole("button", { name: /See a sample plan/ }).first().click();
  await p.getByRole("button", { name: /See my plan/ }).click();
  await p.locator("section.whatif").waitFor({ timeout: 60000 });
  await p.waitForTimeout(9000);
  await p.screenshot({ path: out + "08-mobile-plan.png" });
  await b.close();
  console.log("done");
})();
