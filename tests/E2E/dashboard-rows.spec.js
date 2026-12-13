const { test, expect } = require("@playwright/test");

/*
 * Dashboard rows: each section scrolls sideways and loads more teams as you
 * reach its end (public/js/dashboard-rows.js, DashboardController::more()).
 * Needs more than 16 public teams, as docs/database/seed-demo.sql has.
 */

async function signIn(page) {
  await page.goto("/login");
  await page.getByLabel("Email address").fill("e2e@example.com");
  await page.getByLabel("Password").fill("TestPassword123!");
  await page.getByRole("button", { name: "Sign In" }).click();
  await expect(page).toHaveURL("/dashboard");
}

test("scrolling to the end of a row loads more teams, each once", async ({ page }) => {
  await signIn(page);

  const row = page.locator('[data-dashboard-row="recent"]');
  const cards = row.locator(":scope > .team-card");

  test.skip((await row.getAttribute("data-has-more")) !== "1", "Needs more than 16 public teams.");

  await expect(cards).toHaveCount(16);

  const previous = page.getByRole("button", { name: "Previous recently shared" });
  const next = page.getByRole("button", { name: "Next recently shared" });

  await expect(previous).toBeDisabled();

  // Keep scrolling to the end until nothing more loads.
  await expect(async () => {
    await row.evaluate((element) => element.scrollTo({ left: element.scrollWidth, behavior: "instant" }));
    await expect(next).toBeDisabled({ timeout: 1000 });
  }).toPass({ timeout: 20000 });

  expect(await cards.count()).toBeGreaterThan(16);

  const links = await row.locator(".team-card-link").evaluateAll((elements) =>
    elements.map((element) => element.getAttribute("href")),
  );

  expect(new Set(links).size).toBe(links.length);
  await expect(previous).toBeEnabled();
});

test("the arrows scroll a row", async ({ page }) => {
  await signIn(page);

  const row = page.locator('[data-dashboard-row="popular"]');

  test.skip((await row.locator(":scope > .team-card").count()) < 9, "Needs a row wider than the page.");

  await page.getByRole("button", { name: "Next popular teams" }).click();
  await expect.poll(() => row.evaluate((element) => element.scrollLeft)).toBeGreaterThan(100);

  await page.getByRole("button", { name: "Previous popular teams" }).click();
  await expect.poll(() => row.evaluate((element) => element.scrollLeft)).toBeLessThan(10);
});

test("the cards endpoint only takes known rows and sensible offsets", async ({ page }) => {
  // Guests are sent to sign in.
  const guest = await page.request.get("/dashboard/sections/popular?offset=12", { maxRedirects: 0 });
  expect(guest.status()).toBe(302);

  await signIn(page);

  expect((await page.request.get("/dashboard/sections/popular?offset=12")).status()).toBe(200);
  expect((await page.request.get("/dashboard/sections/users?offset=0")).status()).toBe(404);
  expect((await page.request.get("/dashboard/sections/popular?offset=-1")).status()).toBe(400);
  expect((await page.request.get("/dashboard/sections/popular?offset=abc")).status()).toBe(400);
});
