const { test, expect } = require("@playwright/test");

/*
 * The About page: up-to-date sections, credits for everything Brymon uses,
 * and the code link. Text fades in through public/js/reveal.js.
 */

test("the About page covers features, credits, the code, and releases", async ({
  page,
}) => {
  await page.goto("/about");

  await expect(page.getByRole("heading", { level: 1, name: "Built for Pokémon trainers." })).toBeVisible();

  // The starters as Pokémon HOME renders, described once for screen readers.
  const starters = page.getByRole("img", { name: "Bulbasaur, Pikachu, Charmander, and Squirtle" });

  await expect(starters.locator("img")).toHaveCount(4);
  await expect
    .poll(() =>
      starters
        .locator("img")
        .evaluateAll((images) => images.filter((image) => image.complete && image.naturalWidth > 0).length),
    )
    .toBe(4);

  for (const heading of ["Build", "Analyze", "Share"]) {
    await expect(page.getByRole("heading", { level: 3, name: heading, exact: true })).toBeAttached();
  }

  // Every data source and the sprites are credited, with the fan disclaimer.
  for (const credit of ["PokéAPI", "Smogon", "@smogon/calc", "Pokémon Showdown"]) {
    await expect(page.locator(".about-credit").getByRole("link", { name: new RegExp(credit) })).toBeAttached();
  }
  await expect(page.locator(".about-disclaimer")).toContainText(
    "isn't affiliated with or endorsed by Nintendo",
  );

  const codeLink = page.getByRole("link", { name: /View the code on GitHub/ });

  await expect(codeLink).toHaveAttribute("href", "https://github.com/bryanarius/Brymon-Team-Builder");
  await expect(codeLink).toHaveAttribute("rel", /noopener/);

  // The current release is marked, and the old "Version 2.1" box is gone.
  await expect(page.locator(".about-release.is-current h3")).toHaveText("Version 3");
  await expect(page.getByRole("link", { name: "Send feedback" })).toHaveAttribute("href", "/feedback");
});

test("sections fade in as you scroll to them", async ({ page }) => {
  await page.goto("/about");

  const releases = page.locator(".about-release").last();

  await expect(releases).not.toHaveClass(/is-revealed/);
  await releases.scrollIntoViewIfNeeded();
  await expect(releases).toHaveClass(/is-revealed/);
  await expect(releases).toBeVisible();
});

test("without JavaScript, everything on the About page is visible", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();

  try {
    await page.goto("/about");

    await expect(page.getByRole("heading", { name: "How Brymon got here." })).toBeVisible();
    await expect(page.getByRole("link", { name: /View the code on GitHub/ })).toBeVisible();
  } finally {
    await context.close();
  }
});
