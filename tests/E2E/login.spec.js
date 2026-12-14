const { test, expect } = require("@playwright/test");

test("user can login and logout", async ({ page }) => {
  await page.goto("/login");

  await page.getByLabel("Email address").fill("e2e@example.com");

  await page.getByLabel("Password").fill("TestPassword123!");

  await page.getByRole("button", { name: "Sign In" }).click();

  // Login succeeded and redirected to the dashboard.
  await expect(page).toHaveURL("/dashboard");

  // The URL changes before deferred scripts run; wait for navigation.js to
  // attach the account menu's click handler.
  await page.waitForLoadState("load");

  // Account menu should now exist because Auth::check() is true.
  const accountMenuButton = page.locator("#account-menu-button");

  await expect(accountMenuButton).toBeVisible();

  await accountMenuButton.click();

  // Make sure clicking the account button actually opened the dropdown.
  const accountDropdown = page.locator("#account-menu-dropdown");

  await expect(accountDropdown).toBeVisible();

  // Use the desktop logout button specifically.
  await page.locator(".account-menu-logout").click();

  // Logout redirects home.
  await expect(page).toHaveURL("/");

  // And the logged-out navigation should now show Sign In.
  await expect(
    page.getByRole("link", { name: "Sign In" }).first(),
  ).toBeVisible();
});

test("the session cookie can't be read by page scripts or sent cross-site", async ({ page, context }) => {
  await page.goto("/login");

  const session = (await context.cookies()).find((cookie) => cookie.name === "PHPSESSID");

  expect(session?.httpOnly).toBe(true);
  expect(session?.sameSite).toBe("Lax");
  // Not readable from JavaScript on the page.
  expect(await page.evaluate(() => document.cookie)).not.toContain("PHPSESSID");
  // Secure is production-only (local development is plain HTTP).
});

test("after five wrong passwords, sign-in for that email pauses", async ({ page }) => {
  // A new address each run, so the lockout never touches a real account.
  const email = `lockout-${Date.now()}@example.com`;

  const attempt = async () => {
    await page.goto("/login");
    await page.getByLabel("Email address").fill(email);
    await page.getByLabel("Password").fill("not-the-password");

    const [response] = await Promise.all([
      page.waitForResponse((r) => r.url().endsWith("/login") && r.request().method() === "POST"),
      page.getByRole("button", { name: "Sign In" }).click(),
    ]);

    return response.status();
  };

  for (let i = 0; i < 5; i++) {
    expect(await attempt()).toBe(200);
    await expect(page.getByRole("alert")).toContainText("Invalid email or password.");
  }

  expect(await attempt()).toBe(429);
  await expect(page.getByRole("alert")).toContainText(/Too many failed sign-in attempts\. Please try again in 1[45] minutes/);
});
