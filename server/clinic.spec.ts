import { test, expect, type Page, type BrowserContext } from "@playwright/test";
import { TOTP } from "otpauth";
test("isolated fitting, withdrawal, inactivity and switching customers", async ({
  page,
}) => {
  test.skip(process.env.SYNTHETIC !== "true");
  page.on("pageerror", (error) => console.log(error.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") console.log(msg.text().slice(0, 180));
  });
  await page.goto("/#try-on");
  async function login(id: string) {
    await page.getByLabel("Account").fill(id);
    await page
      .getByLabel("Password", { exact: true })
      .fill(process.env["PASS_" + id]!);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();

    await expect(page.getByText("Sign out")).toBeVisible({ timeout: 30000 });
  }
  await login("customer");
  await page.getByRole("button", { name: "45°", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "45°", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  const frame = page.frameLocator("iframe");
  async function open() {
    await page
      .getByRole("button", { name: "Start live try-on", exact: true })
      .click();
    await expect(page.locator("iframe")).toHaveCount(0);
    for (const box of await page.getByRole("checkbox").all()) await box.check();
    await page.getByText("Continue", { exact: true }).click();
    await expect(frame.getByLabel("Start Camera")).toBeVisible({
      timeout: 30000,
    });
  }
  await open();
  await frame.getByLabel("Start Camera").click();
  await expect(frame.getByText("Stop Camera", { exact: true })).toBeVisible({
    timeout: 30000,
  });
  await page.getByText("Withdraw consent").click();
  await expect(page.locator("iframe")).toHaveCount(0);
  await page.clock.install();
  await open();
  await page.clock.fastForward(121000);
  await expect(page.locator("iframe")).toHaveCount(0);
  await page.getByText("Style Passport", { exact: true }).click();
  await page.getByRole("button", { name: "Warm", exact: true }).click();
  await page.keyboard.press("Escape");
  await page.clock.resume();
  await page.getByText("Sign out").click();
  await login("guest2");
  await page.getByRole("button", { name: "Try-on", exact: true }).click();
  await page.getByText("Style Passport", { exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Warm", exact: true }),
  ).toHaveAttribute("aria-pressed", "false");
});
test("customer can submit a frame-only quote and accept it", async ({
  page,
}) => {
  test.skip(process.env.SYNTHETIC !== "true");
  await page.goto("/#compare");
  await page.getByLabel("Account").fill("customer");
  await page
    .getByLabel("Password", { exact: true })
    .fill(process.env.PASS_customer!);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.getByRole("button", { name: "Add frame" }).click();
  await page.locator(".picker .pair").first().click();
  await page
    .getByRole("button", { name: "Frame only", exact: true })
    .click({ timeout: 20000 });
  await page.getByRole("button", { name: "Continue" }).click();
  await page
    .getByRole("button", { name: "Accept quote" })
    .click({ timeout: 20000 });
  await expect(
    page.getByRole("heading", { name: "Awaiting deposit" }),
  ).toBeVisible({
    timeout: 15000,
  });
});
test("new customer registration, logout and returning sign-in", async ({
  page,
}) => {
  test.skip(process.env.SYNTHETIC !== "true");
  const { randomUUID } = await import("node:crypto");
  const id = "signup_" + randomUUID().replaceAll("-", "");
  const password = randomUUID();
  await page.goto("/#my-orders");
  await page.getByRole("button", { name: "Create customer account" }).click();
  await page.getByLabel("Username").fill(id);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm password").fill(password + "x");
  await page
    .getByRole("button", { name: "Create account", exact: true })
    .click();
  await expect(page.getByRole("alert")).toHaveText("Passwords must match.");
  await page.getByLabel("Confirm password").fill(password);
  await page
    .getByRole("button", { name: "Create account", exact: true })
    .click();
  await expect(
    page.getByText(
      "Choose a frame in Browse or Compare to create your first quote.",
    ),
  ).toBeVisible();
  await page.getByText("Sign out").click();
  await page.getByLabel("Account").fill(id);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByText("Sign in", { exact: true }).click();
  await expect(page.getByText("Explore frames")).toBeVisible({
    timeout: 30000,
  });
  await page.getByText("Sign out").click();
  await expect(page.getByLabel("Account")).toBeVisible();
  const { PrismaClient } = await import("@prisma/client");
  const db = new PrismaClient();
  await db.$transaction([
    db.patient.delete({ where: { id, owner: id } }),
    db.staff.delete({ where: { id, role: "customer" } }),
  ]);
  await db.$disconnect();
});

test("prescription quote through approval, cash, quality, pickup and after-care", async ({
  browser,
}) => {
  test.skip(
    process.env.SYNTHETIC !== "true" ||
      !process.env.DATABASE_URL?.includes("127.0.0.1:55432/specaura_test_"),
  );
  test.setTimeout(240000);
  const contexts: BrowserContext[] = [];
  const button = (page: Page, name: string) =>
    page.getByRole("button", { name, exact: true });
  async function signIn(id: string) {
    const context = await browser.newContext();
    contexts.push(context);
    const view = await context.newPage();
    view.setDefaultTimeout(15000);
    await view.goto("http://127.0.0.1:5183/#browse");
    if (id !== "customer") {
      await button(view, "Staff").click();
      const otp = new TOTP({ secret: process.env["MFA_" + id] });
      if (Date.now() % 30000 > 27500)
        await new Promise((resolve) => setTimeout(resolve, 2600));
      await view.getByLabel("Staff verification code").fill(otp.generate());
    }
    await view.locator("[name=id]").fill(id);
    await view.locator("[name=password]").fill(process.env["PASS_" + id]!);
    await button(view, "Sign in").click();
    await expect(button(view, "Sign out")).toBeVisible({ timeout: 20000 });
    return view;
  }
  const customer = await signIn("customer");
  await button(customer, "Continue").click();
  const summary = customer.locator(".opt-summary");
  await expect(summary).toBeVisible();
  const reference = (await summary.locator("p").first().innerText()).split(
    " ",
  )[0];
  async function openOrder(role: string) {
    const view = await signIn(role);
    await view
      .getByRole("combobox", { name: "Patient" })
      .selectOption("customer");
    await view
      .locator(".opt-orders aside button")
      .filter({ hasText: reference })
      .click();
    return view;
  }
  async function confirm(view: Page) {
    for (const check of await view.getByRole("checkbox").all())
      await check.check();
    await button(view, "Confirm").click();
    await expect(
      view.getByText("Order updated.", { exact: true }),
    ).toBeVisible();
  }
  const clinician = await openOrder("clinical");
  await button(clinician, "Approve prescription").click();
  await clinician.getByLabel("Right sphere (D)").fill("-1.25");
  await clinician.getByLabel("Left sphere (D)").fill("-1.5");
  await confirm(clinician);
  await button(customer, "Refresh").click();
  await button(customer, "Accept quote").click();
  await expect(
    customer.getByRole("heading", { name: "Awaiting deposit" }),
  ).toBeVisible();
  const cashier = await openOrder("cashier");
  await button(cashier, "Record cash").click();
  await confirm(cashier);
  await expect(
    cashier.getByRole("heading", { name: "In preparation" }),
  ).toBeVisible();
  await button(cashier, "Record cash").click();
  await confirm(cashier);
  await expect(button(cashier, "Record cash")).toHaveCount(0);
  // A paid order can change material without charging or reserving again.
  await button(clinician, "Refresh").click();
  await button(clinician, "Update material").click();
  await clinician.getByLabel("New material").fill("Synthetic test lens");
  await confirm(clinician);
  await button(customer, "Refresh").click();
  await expect(customer.locator(".journey")).toContainText("material changed");
  await button(customer, "Accept quote").click();
  await expect(
    customer.getByRole("heading", { name: "Payment review required" }),
  ).toBeVisible();
  await button(cashier, "Refresh").click();
  await button(cashier, "Review payment").click();
  await expect(cashier.locator(".opt-editor dl>div")).toHaveCount(2);
  await confirm(cashier);
  await expect(button(cashier, "Record cash")).toHaveCount(0);
  const inventory = await openOrder("inventory");
  await button(inventory, "Prepare").click();
  await confirm(inventory);
  const quality = await openOrder("quality");
  await button(quality, "Approve quality").click();
  await confirm(quality);
  await button(customer, "Refresh").click();
  await button(customer, "Get collection code").click();
  await expect(customer.getByRole("timer")).toBeVisible();
  await button(clinician, "Refresh").click();
  await button(clinician, "Correct prescription").click();
  await clinician.getByLabel("Right sphere (D)").fill("-1.75");
  await clinician.getByLabel("Left sphere (D)").fill("-1.5");
  await confirm(clinician);
  await button(customer, "Refresh").click();
  await expect(
    customer.getByLabel("Collection code", { exact: true }),
  ).toHaveCount(0);
  await expect(customer.locator(".journey")).toContainText("recorded payments");
  await expect(customer.locator(".journey em")).toHaveCount(3);
  await button(clinician, "Approve prescription").click();
  await confirm(clinician);
  await button(inventory, "Refresh").click();
  await button(inventory, "Prepare").click();
  await confirm(inventory);
  await button(quality, "Refresh").click();
  await button(quality, "Approve quality").click();
  await confirm(quality);
  await button(customer, "Refresh").click();
  await button(customer, "Get collection code").click();
  const code = await customer
    .getByLabel("Collection code", { exact: true })
    .inputValue();
  const pickup = await openOrder("release");
  await button(pickup, "Security").click();
  await expect(
    pickup.getByRole("heading", { name: "Approval checks", exact: true }),
  ).toBeVisible();
  await pickup.getByPlaceholder("Order ID, frame or status").fill(reference);
  await expect(pickup.locator(".opt-orders aside button")).toHaveCount(1);
  await expect(pickup.locator(".check-grid [data-current=true]")).toHaveCount(
    6,
  );
  await expect(pickup.locator(".check-note")).toContainText("single-use");
  await button(pickup, "History").click();
  await expect(pickup.locator(".check-log")).toContainText("quality");
  await button(pickup, "Pickup").click();
  await expect(
    pickup.getByRole("heading", { name: "Pickup", exact: true }),
  ).toBeVisible();
  await button(pickup, "Release").click();
  await pickup.getByLabel("Collection code").fill(code);
  await confirm(pickup);
  await expect(pickup.getByRole("heading", { name: "Released" })).toBeVisible();
  const service = await openOrder("service");
  await button(service, "Record service").click();
  await service
    .getByLabel("Repair or adjustment details")
    .fill("Synthetic temple adjustment");
  await confirm(service);
  await button(customer, "Refresh").click();
  await customer.getByText("Order history").click();
  await expect(customer.getByText("Synthetic temple adjustment")).toBeVisible();
  await expect(customer.locator(".order-history")).toContainText(
    "Payment reviewed",
  );
  await expect(
    customer.locator(".order-history").getByText(/Payment recorded/),
  ).toHaveCount(2);
  for (const context of contexts) await context.close();
});

test("catalog filtering, preview, mobile quotation and comparison", async ({
  page,
}) => {
  test.skip(process.env.SYNTHETIC !== "true");
  await page.goto("/#browse");
  await page.getByLabel("Account", { exact: true }).fill("guest2");
  await page
    .getByLabel("Password", { exact: true })
    .fill(process.env.PASS_guest2!);
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("Sign in").click();
  await expect(page.locator(".take")).toHaveCount(12, { timeout: 30000 });
  await button("Compare The Everyday").click();
  await button("Undo").click();
  await expect(button("Compare The Everyday")).toBeVisible();
  const preview = page.locator("#quotation img");
  const original = await preview.getAttribute("src");
  await page.getByRole("button", { name: /Blue-light filter/ }).click();
  await expect
    .poll(() => preview.getAttribute("src").then((src) => src !== original))
    .toBe(true);
  await expect(page.locator(".breakdown")).toContainText("4,690");
  await page.getByLabel("Search frames").fill("no-such-frame");
  await button("Clear filters").click();
  await button("Compare The Everyday").click();
  await button("Compare The Muse").click();
  await page.locator(".take").filter({ hasText: "The Muse" }).click();
  await expect(page.locator("#quotation")).toContainText("The Muse");
  await button("View in 3D").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 375, height: 812 });
  await page.locator(".quote-dock").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await button("Frame only").click();
  await expect(page.locator("dialog .breakdown")).toContainText("2,890");
  await page.keyboard.press("Escape");
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
    .toBeLessThanOrEqual(375);
  await button("Compare").click();
  await expect(page.locator(".compare-item")).toHaveCount(2);
  const before = await page.locator(".comparison tbody tr").count();
  await page.getByLabel("Show differences only").check();
  expect(
    await page.locator(".comparison tbody tr").count(),
  ).toBeLessThanOrEqual(before);
  await page.getByRole("button", { name: /Remove The Muse/ }).click();
  await expect(page.locator("#quotation")).toContainText("The Everyday");
});

test("one card per design with the exact finish preserved across fitting, passport and order", async ({
  page,
}) => {
  test.skip(process.env.SYNTHETIC !== "true");
  await page.goto("/#browse");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await page.getByLabel("Account", { exact: true }).fill("guest2");
  await page
    .getByLabel("Password", { exact: true })
    .fill(process.env.PASS_guest2!);
  await button("Sign in").click();
  await expect(page.locator(".take")).toHaveCount(12, { timeout: 30000 });
  const seen = new Set(await page.locator(".designs h3").allTextContents());
  expect(seen.size).toBe(12);
  await page.locator(".design").last().scrollIntoViewIfNeeded();
  await expect(page.locator(".design img").last()).toBeVisible();
  await button("Filters").click();
  await button("Hexagon").click();
  await button("View results (1)").click();
  await expect(page.locator(".designs article")).toHaveCount(1);
  await button("Gold").click();
  await expect(page.locator(".take")).toContainText("Gold");
  await expect(page.locator("#quotation")).toContainText("Gold");
  await button("Compare The Prism Gold").click();
  await button("Virtual try-on").click();
  await expect(button("Gold")).toHaveAttribute("aria-pressed", "true");
  await button("Start live try-on").click();
  const dialog = page.getByRole("dialog");
  for (const i of [0, 1]) await dialog.getByRole("checkbox").nth(i).check();
  await button("Continue").click();
  const capture = page.frameLocator("iframe");
  await expect(
    capture.getByRole("button", { name: "Try The Prism Gold" }),
  ).toHaveAttribute("aria-pressed", "true", { timeout: 30000 });
  await capture.getByRole("button", { name: "More designs" }).click();
  await expect(capture.locator(".photobooth-filmstrip button")).toHaveCount(4);
  await capture.locator(".photobooth-filmstrip button").first().click();
  await button("Withdraw consent").click();
  await expect(button("Gold")).toHaveAttribute("aria-pressed", "true");
  await button("Style Passport").click();
  await button("Save passport").click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await button("Style Passport").click();
  await expect(button("Delete passport")).toBeVisible();
  await page.keyboard.press("Escape");
  await button("View quote").click();
  await expect(page.locator("#quotation")).toContainText("Gold");
  await button("Compare").click();
  await expect(page.locator(".comparison")).toContainText("Gold");
  await button("Frame only").click();
  await button("Continue").click();
  await expect(page.locator(".opt-summary")).toContainText("Gold");
  await expect(page.locator(".bill")).toContainText("3,790");
  await page.reload();
  await button("Compare").click();
  await expect(page.locator(".comparison")).toContainText("Gold");
  await button("Style Passport").click();
  await button("Delete passport").click();
  await expect(button("Delete passport")).toHaveCount(0);
});

test("receiving updates only one finish and reports group orders by design", async ({
  page,
}) => {
  test.skip(
    process.env.SYNTHETIC !== "true" ||
      !process.env.DATABASE_URL?.includes("specaura_test_"),
  );
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  async function signIn(id: string) {
    await button("Staff").click();
    await page.locator("[name=id]").fill(id);
    await page.locator("[name=password]").fill(process.env["PASS_" + id]!);
    if (Date.now() % 30000 > 26000)
      await new Promise((resolve) => setTimeout(resolve, 4100));
    await page
      .getByLabel("Staff verification code")
      .fill(new TOTP({ secret: process.env["MFA_" + id] }).generate());
    await button("Sign in").click();
    await expect(button("Sign out")).toBeVisible({ timeout: 30000 });
  }
  await page.goto("/#receiving");
  await signIn("inventory");
  await page.getByLabel("Frame design").selectOption("The Prism");
  await page
    .getByRole("combobox", { name: "Color", exact: true })
    .selectOption("38");
  const numbers = page.locator(".stock-numbers strong");
  await expect(numbers.first()).toHaveText("5");
  await page.getByLabel("Supplier").fill("Test delivery");
  await page.getByLabel("Units received").fill("3");
  await expect(numbers.last()).toHaveText("8");
  await button("Add to stock").click();
  await expect(numbers.first()).toHaveText("8");
  await expect(
    page.getByRole("combobox", { name: "Color", exact: true }),
  ).toHaveValue("38");
  await page
    .getByRole("combobox", { name: "Color", exact: true })
    .selectOption("37");
  await expect(numbers.first()).toHaveText("5");
  await page.setViewportSize({ width: 375, height: 812 });
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
    .toBeLessThanOrEqual(375);
  await button("Sign out").click();
  await page.getByLabel("Account", { exact: true }).fill("guest2");
  await page
    .getByLabel("Password", { exact: true })
    .fill(process.env.PASS_guest2!);
  await button("Sign in").click();
  await page.getByLabel("Search frames").fill("Prism");
  await button("Gold").click();
  await page.locator(".quote-dock").click();
  await button("Frame only").click();
  await button("Continue").click();
  await expect(page.locator(".opt-summary")).toContainText("Gold");
  await button("Sign out").click();
  await signIn("export");
  await page
    .locator(".sales-report summary")
    .filter({ hasText: "The Prism" })
    .click();
  await expect(page.locator(".sales-report details[open]")).toContainText(
    "Gold #38",
  );
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
    .toBeLessThanOrEqual(375);
});

test("Blade mounts the Vite entry and preserves the clinic session boundary", async ({
  request,
}) => {
  const root = await request.get("/");
  expect(root.ok()).toBe(true);
  expect(root.headers()["permissions-policy"]).toContain(
    "http://127.0.0.1:5174",
  );
  const markup = await root.text();
  expect(markup).toContain('id="root"');
  const entry = markup.match(
    /<script[^>]+src="([^"]+\/build\/assets\/main-[^"]+\.js)"/,
  )?.[1];
  expect(entry).toBeTruthy();
  const script = await request.get(entry!);
  expect(script.ok()).toBe(true);
  expect(script.headers()["content-type"]).toContain("javascript");
  const catalog = await request.get("/api/catalog");
  expect(catalog.headers()["cache-control"]).toContain("no-store");
  expect(await catalog.json()).toHaveLength(64);
  const me = await request.post("/api/command", {
    headers: { origin: "http://127.0.0.1:5183" },
    data: { action: "me" },
  });
  expect(await me.json()).toMatchObject({ anonymous: true });
  expect(
    (
      await request.get("/api/command", {
        headers: { accept: "application/json" },
      })
    ).status(),
  ).toBe(405);
});
