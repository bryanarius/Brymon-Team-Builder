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

test("feature rows reveal their text and visuals as you scroll", async ({ page }) => {
  await page.goto("/");

  const rows = page.locator(".feature-row");

  await expect(rows).toHaveCount(4);

  for (const [index, heading] of [
    [0, "See every weakness before your opponent does."],
    [1, "Know the KO before you click."],
    [2, "Build from what's winning right now."],
    [3, "Share teams. Find trainers worth following."],
  ]) {
    const row = rows.nth(index);

    await row.scrollIntoViewIfNeeded();
    await expect(row.locator("[data-reveal]")).toHaveClass(/is-revealed/);
    await expect(row.getByRole("heading", { level: 3 })).toHaveText(heading);
    await expect(row.locator("figure")).toBeVisible();
  }

  // The chart's six type rows, filled in by the real type chart.
  await expect(rows.nth(0).locator("tbody tr")).toHaveCount(6);
  // The social card's notification slides in.
  await expect(rows.nth(3).locator(".feature-social-toast")).toBeVisible();
  await expect(rows.nth(3).locator(".feature-social-toast")).toContainText("liked your team");
});

test("without JavaScript, the feature text is all visible", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();

  try {
    await page.goto("/");

    // data-reveal only hides text once the script runs.
    await expect(page.getByRole("heading", { name: "Know the KO before you click." })).toBeVisible();
    await expect(page.getByRole("link", { name: /Open the calculator/ })).toBeVisible();
  } finally {
    await context.close();
  }
});
