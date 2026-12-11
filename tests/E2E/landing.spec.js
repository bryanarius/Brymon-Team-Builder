const { test, expect } = require("@playwright/test");

/*
 * The home page hero: PHP renders the headline, and a React island
 * (resources/ts/landing) renders this month's meta team beside it.
 * Component details are covered by tests/TS/HeroMetaTeam.test.tsx.
 */

test("the hero shows six meta Pokémon next to the headline", async ({
  page,
}) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", { level: 1, name: /Build Your Ultimate/ }),
  ).toBeVisible();

  const hero = page.locator(".landing-hero");

  // Live stats if the server has them cached, otherwise the showcase team.
  await expect(hero.locator("figcaption")).toHaveText(
    /Top 6 in .+ this month|Build a team like this one/,
  );
  await expect(hero.getByRole("listitem")).toHaveCount(6);

  // Every sprite loaded (none broken).
  await expect
    .poll(() =>
      hero
        .locator("img")
        .evaluateAll((images) => images.filter((image) => image.complete && image.naturalWidth > 0).length),
    )
    .toBe(6);
});

test("the headline and buttons work without JavaScript", async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();

  try {
    await page.goto("/");

    await expect(
      page.getByRole("heading", { level: 1, name: /Build Your Ultimate/ }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Start Building" })).toBeVisible();
  } finally {
    await context.close();
  }
});

test("the Showdown demo plays when it scrolls into view", async ({ page }) => {
  await page.goto("/");

  const demo = page.locator(".showdown-demo");

  // Not until you get there.
  await expect(demo).toHaveAttribute("data-phase", "waiting");

  await page.locator(".home-import-demo").scrollIntoViewIfNeeded();

  await expect(demo).toHaveAttribute("data-phase", "done", { timeout: 10000 });
  await expect(demo.getByText(/3 Pokémon are weak to/)).toBeVisible();
  await expect(demo.locator(".showdown-demo-slot.is-filled")).toHaveCount(6);
});

test("with reduce motion on, the demo shows the finished team at once", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.locator(".home-import-demo").scrollIntoViewIfNeeded();

  // Well under the ~2.5 seconds the animation takes.
  await expect(page.locator(".showdown-demo")).toHaveAttribute("data-phase", "done", {
    timeout: 1000,
  });
});
