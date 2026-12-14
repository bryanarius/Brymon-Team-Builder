const { test, expect } = require("@playwright/test");

/*
 * The Saved Teams page names each Pokémon for screen readers, rather than
 * "Pokémon #6". Uses demo_leon's teams from docs/database/seed-demo.sql.
 */

test("saved team sprites are labelled with the Pokémon's name", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email address").fill("demo_leon@demo.brymon.local");
  await page.getByLabel("Password").fill("DemoPass123!");
  await page.getByRole("button", { name: "Sign In" }).click();
  await expect(page).toHaveURL("/dashboard");

  await page.goto("/teams");

  const sprites = page.locator(".pokemon-preview-slot.is-populated img");

  await expect(sprites.first()).toBeVisible();
  await expect(page.getByRole("img", { name: "Charizard" }).first()).toBeVisible();

  const labels = await sprites.evaluateAll((images) => images.map((image) => image.alt));

  expect(labels.filter((label) => label.startsWith("Pokémon #"))).toEqual([]);
});
