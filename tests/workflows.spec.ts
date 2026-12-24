import { test, expect, chromium, type Page } from "@playwright/test";
test.beforeEach(async ({ page }, info) => {
  if (!info.title.startsWith("terms agreement"))
    await page.addInitScript(() =>
      localStorage.setItem("specaura.v1.termsAccepted", "true"),
    );
});
const phase = (page: Page, n: number) =>
  page
    .getByRole("navigation", { name: "Workflow phases" })
    .getByRole("button")
    .nth(n)
    .click();
test("AR illustration switches frames and supports paused motion", async ({
  page,
}) => {
  await page.goto("/#try-on");
  await expect(
    page.getByRole("img", {
      name: "Cartoon character with eyes following the cursor and selectable 3D glasses",
    }),
  ).toBeVisible();
  await expect(page.locator(".phase-nav button[aria-current]")).toHaveCSS(
    "background-color",
    "rgb(8, 123, 113)",
  );
  const styles = page.locator(".ar-style-picker button");
  await expect(styles).toHaveCount(4);
  await styles.nth(2).click();
  await expect(styles.nth(2)).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Pause eye tracking" }).click();
  await expect(
    page.getByRole("button", { name: "Resume eye tracking" }),
  ).toBeVisible();
});
test("each phase is directly accessible, fits 16:9, and works on mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 810 });
  await page.goto("/");
  const shell = await page.locator(".mac-app-window").boundingBox();
  expect(shell?.x).toBe(0);
  expect(shell?.y).toBe(0);
  expect(shell?.width).toBe(1440);
  await expect(page.locator(".show-brand img")).toHaveAttribute(
    "src",
    "/brand/g-optical-original.png",
  );
  await expect(page.locator(".thumbnail-strip>button")).toHaveCount(4);
  await expect(
    page.getByText("Interactive prototype", { exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByText("Demo records · Simulated approvals & payments", {
      exact: true,
    }),
  ).toHaveCount(0);
  await expect(
    page.getByText("Use ← → to move between phases", { exact: true }),
  ).toHaveCount(0);
  const canvas = page.locator(".frame-display canvas");
  await expect(canvas).toBeVisible();
  const before = await canvas.evaluate((c) =>
    (c as HTMLCanvasElement).toDataURL(),
  );
  await canvas.focus();
  await page.keyboard.press("ArrowRight");
  const after = await canvas.evaluate((c) =>
    (c as HTMLCanvasElement).toDataURL(),
  );
  expect(after).not.toBe(before);
  await expect(
    page.getByText("3D preview unavailable", { exact: true }),
  ).toHaveCount(0);
  for (let i = 0; i < 9; i++) {
    await phase(page, i);
    await expect(page.locator(".module-stage")).toBeVisible();
    await page.screenshot({
      path: `test-results/phase-${i + 1}.png`,
      animations: "disabled",
    });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollHeight <= innerHeight,
      ),
    ).toBe(true);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.setViewportSize({ width: 1024, height: 768 });
  await phase(page, 1);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: "test-results/tryon-ipad-landscape.png",
    animations: "disabled",
  });
  await page.setViewportSize({ width: 768, height: 1024 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.setViewportSize({ width: 390, height: 844 });
  for (let i = 0; i < 9; i++) {
    await phase(page, i);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await phase(page, 0);
  await page.screenshot({
    path: "test-results/showcase-mobile.png",
    fullPage: true,
    animations: "disabled",
  });
});
test("browse, four-frame comparison, quotes and preference persistence", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "View The Weekender", exact: true })
    .click();
  await page.getByRole("button", { name: "Select", exact: true }).click();
  await phase(page, 2);
  await expect(page.locator(".comparison-frames>div")).toHaveCount(4);
  await page.getByRole("button", { name: "Frame only", exact: true }).click();
  await expect(page.locator(".quote-options")).not.toContainText("lenses ₱");
  await page.getByRole("button", { name: "Save passport" }).click();
  expect(
    await page.evaluate(
      () =>
        JSON.parse(localStorage.getItem("specaura.v1.passport")!).selected
          .length,
    ),
  ).toBe(4);
  await page.reload();
  await expect(page.locator(".comparison-frames>div")).toHaveCount(4);
  await phase(page, 0);
  await page.getByRole("button", { name: "Cat-eye", exact: true }).click();
  await expect(page.locator(".frame-caption h2")).toHaveText("The Muse");
  await page.getByRole("button", { name: "Budget", exact: true }).click();
  await page.getByLabel("Budget", { exact: true }).fill("2300");
  await expect(
    page.getByText("No frames in this range.", { exact: false }),
  ).toBeVisible();
});
for (const rx of [true, false])
  test(`${rx ? "prescription" : "frame-only"} module workflow through pickup`, async ({
    page,
  }) => {
    await page.goto("/");
    await phase(page, 2);
    await page
      .getByRole("button", {
        name: rx ? "Prescription lenses" : "Frame only",
        exact: true,
      })
      .click();
    await page.getByRole("button", { name: "Continue" }).click();
    await page
      .getByRole("button", { name: "Pay deposit", exact: true })
      .dblclick();
    await expect(page.getByText("Reserved for you.")).toBeVisible();
    await phase(page, 4);
    if (rx)
      await page.getByRole("button", { name: "Approve", exact: true }).click();
    else await expect(page.getByText("No lens review needed.")).toBeVisible();
    await phase(page, 5);
    await page.getByRole("button", { name: "Prepare", exact: true }).click();
    for (const box of await page.getByRole("checkbox").all()) await box.check();
    await page.getByRole("button", { name: "Approve", exact: true }).click();
    await phase(page, 6);
    await expect(
      page.getByRole("button", { name: "Release", exact: true }),
    ).toBeDisabled();
    await page.getByRole("button", { name: "Settle balance" }).click();
    await page.getByRole("textbox", { name: "Collection code" }).fill("000000");
    await page.getByRole("button", { name: "Verify", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("482619");
    await page.getByRole("textbox", { name: "Collection code" }).fill("482619");
    await page.getByRole("button", { name: "Verify", exact: true }).click();
    await page.getByRole("button", { name: "Release", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Collected.", exact: true }),
    ).toBeVisible();
    await phase(page, 7);
    await page
      .getByRole("textbox", { name: "Service notes" })
      .fill("Temple adjusted.");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.locator(".service-history")).toContainText(
      "Temple adjusted.",
    );
    await page.reload();
    await expect(page.getByText("View service history (1)")).toBeVisible();
    const order = await page.evaluate(
      () => JSON.parse(localStorage.getItem("specaura.v1.showcase")!).order,
    );
    expect(order.released).toBe(true);
    expect(order.total).toBe(rx ? 3690 : 2490);
    expect(
      order.timeline.filter((s: string) => s.includes("Demo payment")),
    ).toHaveLength(1);
  });
test("security invalidates dependent approvals and blocks release", async ({
  page,
}) => {
  await page.goto("/#security");
  await page
    .getByRole("button", { name: "Edit prescription", exact: true })
    .click();
  await page.getByRole("button", { name: "Release", exact: true }).click();
  await expect(
    page.getByText("Release blocked: prescription changed.", { exact: true }),
  ).toBeVisible();
  await expect(
    page.locator(".evidence").filter({ hasText: "Payment" }),
  ).toContainText("Current");
  await expect(
    page.locator(".evidence").filter({ hasText: "Preparation" }),
  ).toContainText("Needs review");
  await page.getByRole("button", { name: "Approve prescription" }).click();
  await page.getByRole("button", { name: "Prepare" }).click();
  await page.getByRole("button", { name: "Approve quality" }).click();
  await page.getByRole("button", { name: "Verify collection" }).click();
  await page.getByRole("button", { name: "Release", exact: true }).click();
  await expect(page.locator(".security-focus h2")).toHaveText("Released");
  await page.getByRole("button", { name: "History", exact: true }).click();
  await expect(page.locator(".security-history")).toContainText(
    "Prescription v1",
  );
  await expect(page.locator(".security-history")).toContainText(
    "Prescription v2",
  );
  await page.getByRole("button", { name: "Reset security demo" }).click();
  await expect(page.locator(".security-focus h2")).toHaveText(
    "Ready for pickup",
  );
});
test("camera can be skipped and denied", async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator.mediaDevices, "getUserMedia", {
      value: () =>
        Promise.reject(new DOMException("Denied", "NotAllowedError")),
    }),
  );
  await page.goto("/#try-on");
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(page.locator(".compare-module")).toBeVisible();
  await phase(page, 1);
  await page.getByRole("button", { name: "Try on" }).click();
  await expect(page.locator(".photobooth-window")).toBeVisible();
  await page.screenshot({
    path: "test-results/photobooth.png",
    animations: "disabled",
  });
  await page.getByRole("button", { name: "Start Camera" }).click();
  await expect(page.getByText(/Camera permission denied/)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
test("synthetic camera loads model and releases tracks when closed", async () => {
  const browser = await chromium.launch({
    args: [
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
      "--use-angle=swiftshader",
      "--enable-webgl",
      "--ignore-gpu-blocklist",
      "--enable-unsafe-swiftshader",
    ],
  });
  try {
    const context = await browser.newContext({ permissions: ["camera"] });
    const page = await context.newPage();
    await page.addInitScript(() => {
      localStorage.setItem("specaura.v1.termsAccepted", "true");
      const original = navigator.mediaDevices.getUserMedia.bind(
        navigator.mediaDevices,
      );
      navigator.mediaDevices.getUserMedia = async (c) => {
        const stream = await original(c);
        (window as unknown as { testStream: MediaStream }).testStream = stream;
        return stream;
      };
    });
    await page.goto("http://127.0.0.1:5173/#try-on");
    await page.getByRole("button", { name: "Try on" }).click();
    await page.getByRole("button", { name: "Start Camera" }).click();
    await expect(
      page.getByText("Face not found. Face the camera in even lighting."),
    ).toBeVisible({ timeout: 20000 });
    await page
      .getByRole("button", { name: "Maximize try-on", exact: true })
      .click();
    await expect(page.locator(".camera-window")).toHaveClass(/camera-zoomed/);
    await page
      .getByRole("button", { name: "Restore try-on", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Minimize try-on", exact: true })
      .click();
    expect(
      await page.evaluate(() =>
        (window as unknown as { testStream: MediaStream }).testStream
          .getTracks()
          .every((t) => t.readyState === "ended"),
      ),
    ).toBe(true);
    await page
      .getByRole("button", { name: "Fitting room", exact: true })
      .click();
    await expect(
      page.locator(".camera-status").filter({ hasText: "Camera is off" }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Start Camera", exact: true })
      .click();
    await expect(
      page.getByText("Face not found. Face the camera in even lighting."),
    ).toBeVisible({ timeout: 20000 });
    await page.getByRole("button", { name: "Close try-on" }).click();
    expect(
      await page.evaluate(() =>
        (window as unknown as { testStream: MediaStream }).testStream
          .getTracks()
          .every((t) => t.readyState === "ended"),
      ),
    ).toBe(true);
  } finally {
    await browser.close();
  }
});

test("macOS window controls minimize, reopen and expand", async ({ page }) => {
  await page.goto("/#security");
  await page
    .getByRole("button", { name: "Maximize showcase", exact: true })
    .click();
  await expect(page.locator(".mac-desktop")).toHaveClass(/is-zoomed/);
  await page
    .getByRole("button", { name: "Restore showcase", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Minimize showcase", exact: true })
    .click();
  await expect(page.locator(".mac-app-window")).toBeHidden();
  await page
    .getByRole("button", { name: "Restore Specaura", exact: true })
    .click();
  await expect(page.locator(".mac-app-window")).toBeVisible();
  await page
    .getByRole("button", { name: "Close showcase", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Open Specaura", exact: true })
    .click();
  await expect(page.locator(".mac-app-window")).toBeVisible();
});

test("terms agreement is required once before entry", async ({ page }) => {
  await page.goto("/");
  const dialog = page.getByRole("dialog", { name: "Terms & Conditions" });
  await expect(dialog).toBeVisible({ timeout: 20000 });
  await expect(
    dialog.getByRole("button", { name: "Continue", exact: true }),
  ).toBeDisabled();
  await page
    .getByRole("checkbox", { name: "I agree to the Terms & Conditions" })
    .check();
  await dialog.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await page.reload();
  await expect(
    page.getByRole("navigation", { name: "Workflow phases" }),
  ).toBeVisible({ timeout: 20000 });
  await expect(dialog).toHaveCount(0);
  await page
    .getByRole("navigation", { name: "Workflow phases" })
    .getByRole("button")
    .nth(1)
    .click();
  await page.getByRole("button", { name: "Try on", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Start Camera", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Local preview. Not a clinical measurement."),
  ).toHaveCount(0);
});
