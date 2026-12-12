const { test, expect } = require("@playwright/test");

/*
 * Password helpers on the account pages (public/js/password-field.js):
 * Show / Hide, and on sign up, hints that tick as you type. The rules
 * themselves are covered by tests/JS/password-field.test.js.
 */

test("Show reveals the password and Hide covers it again", async ({ page }) => {
  await page.goto("/login");

  const password = page.getByLabel("Password");
  // By attribute: its name changes from "Show password" to "Hide password".
  const toggle = page.locator("[data-password-toggle]");

  await expect(toggle).toHaveAccessibleName("Show password");
  await password.fill("pikachu-2026");
  await toggle.click();

  await expect(password).toHaveAttribute("type", "text");
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await expect(toggle).toHaveAccessibleName("Hide password");

  await toggle.click();
  await expect(password).toHaveAttribute("type", "password");
});

test("sign-up hints tick as the password gets long enough and matches", async ({
  page,
}) => {
  await page.goto("/register");

  const lengthHint = page.locator('[data-password-hint="length"]');
  const matchHint = page.locator('[data-password-hint="match"]');

  await page.getByLabel("Password", { exact: true }).fill("pika");
  await expect(lengthHint).not.toHaveClass(/is-met/);
  await expect(matchHint).toBeHidden();

  await page.getByLabel("Password", { exact: true }).fill("pikachu-2026");
  await expect(lengthHint).toHaveClass(/is-met/);

  await page.getByLabel("Confirm password").fill("pikachu-20");
  await expect(matchHint).toHaveText("Passwords don't match yet");

  await page.getByLabel("Confirm password").fill("pikachu-2026");
  await expect(matchHint).toHaveText("Passwords match");
  await expect(matchHint).toHaveClass(/is-met/);
});

test("without JavaScript there's no Show button that does nothing", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();

  try {
    await page.goto("/login");

    await expect(page.getByLabel("Password")).toBeVisible();
    await expect(page.getByRole("button", { name: "Show password" })).toHaveCount(0);
  } finally {
    await context.close();
  }
});
