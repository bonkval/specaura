import { chromium, expect } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";

// Use the running Blade entry and real catalog. All account requests stay
// inside this browser context. This check cannot create orders or sessions.
const browser = await chromium.launch({ args: ["--disable-webgl"] });
try {
  const context = await browser.newContext({
    reducedMotion: "reduce",
    viewport: { width: 1280, height: 800 },
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/api/command", (route) => {
    const { action } = route.request().postDataJSON();
    const json =
      action === "me"
        ? {
            id: "sample",
            role: "customer",
            patients: [{ id: "sample" }],
            expires: new Date(Date.now() + 3600000),
          }
        : action === "read"
          ? {
              sales: [
                {
                  id: "example123",
                  frame: 1,
                  paid: 0,
                  total: 2490,
                  clinical: true,
                  rx: 0,
                },
              ],
              history: [],
            }
          : {};
    return route.fulfill({ json });
  });
  const button = (name) => page.getByRole("button", { name, exact: true });
  const audit = async (label) => {
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    for (const v of violations)
      errors.push([
        label,
        v.id,
        v.nodes[0].target.join(),
        v.nodes[0].failureSummary,
      ]);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    );
    if (overflow > 0) errors.push([label, "horizontal overflow", overflow]);
    console.log(
      label,
      violations.length,
      "violations",
      overflow,
      "px overflow",
    );
  };
  await page.goto("http://127.0.0.1:5183/#browse");
  await page.locator(".design .technical-frame").first().waitFor();
  await audit("Browse");
  await button("Compare The Everyday").click();
  await button("Compare The Muse").click();
  await page.setViewportSize({ width: 320, height: 710 });
  await button("Next design").click();
  await expect(page.locator(".rail-controls")).toContainText("2 of 12");
  await button("Previous design").click();
  await expect(page.locator(".rail-controls")).toContainText("1 of 12");
  await audit("Narrow catalog");
  await page.locator(".quote-dock").click();
  await page.getByRole("dialog").waitFor();
  await audit("Quotation");
  await page.keyboard.press("Escape");
  await button("Compare").click();
  await page.getByRole("table").waitFor();
  await audit("Comparison");
  await button("Try-on").click();
  await page.locator(".stage .technical-frame").waitFor();
  await audit("Fitting room");
  await button("Style Passport").click();
  await page.getByRole("dialog").waitFor();
  await audit("Style Passport");
  await page.keyboard.press("Escape");
  await button("My orders").click();
  await page.locator(".journey").waitFor();
  await audit("Order");
  expect(errors).toEqual([]);
} finally {
  await browser.close();
}
