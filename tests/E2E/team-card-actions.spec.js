const { test, expect } = require("@playwright/test");

/*
 * Like and bookmark buttons on team cards (dashboard and profiles). The
 * bookmark rules are covered by tests/Integration/TeamBookmarkTest.php.
 * Uses demo_leon's "Battle Tower Boss" from docs/database/seed-demo.sql,
 * which no other spec likes or bookmarks.
 */

const TEAM = "Battle Tower Boss";

async function signIn(page, email, password) {
  await page.goto("/login");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign In" }).click();
  await expect(page).toHaveURL("/dashboard");
}

function cardButton(page, verb) {
  return page
    .getByRole("button", { name: new RegExp(`^${verb} ${TEAM},`) })
    .first();
}

async function count(button) {
  return Number(await button.locator("[data-team-card-count]").innerText());
}

// Back to not liked / not bookmarked, whatever an earlier run left.
async function reset(page) {
  await page.goto("/u/demo_leon");

  for (const verb of ["Like", "Bookmark"]) {
    const button = cardButton(page, verb);

    if ((await button.getAttribute("aria-pressed")) === "true") {
      await button.click();
      await expect(button).toHaveAttribute("aria-pressed", "false");
    }
  }
}

test("guests see the counts, but no buttons", async ({ page }) => {
  await page.goto("/u/demo_leon");

  const card = page.locator(".team-card").filter({ hasText: TEAM });

  await expect(card.getByRole("button")).toHaveCount(0);
  await expect(card).toContainText(/\d+ likes?/);
  await expect(card).toContainText(/\d+ bookmarks?/);
});

test("signed in, you can like and bookmark from a card", async ({ page }) => {
  await signIn(page, "e2e@example.com", "TestPassword123!");
  await reset(page);

  try {
    const like = cardButton(page, "Like");
    const bookmark = cardButton(page, "Bookmark");
    const likes = await count(like);
    const bookmarks = await count(bookmark);

    await like.click();
    await expect(like).toHaveAttribute("aria-pressed", "true");
    await expect(like.locator("[data-team-card-count]")).toHaveText(String(likes + 1));

    await bookmark.click();
    await expect(bookmark).toHaveAttribute("aria-pressed", "true");
    await expect(bookmark.locator("[data-team-card-count]")).toHaveText(
      String(bookmarks + 1),
    );

    // Saved, shown the same way on the dashboard, and listed under
    // "Bookmarked teams".
    await page.goto("/dashboard");
    await expect(cardButton(page, "Like")).toHaveAttribute("aria-pressed", "true");
    await expect(cardButton(page, "Bookmark")).toHaveAttribute("aria-pressed", "true");

    const bookmarkedSection = page.locator(".dashboard-section").filter({
      has: page.getByRole("heading", { name: "Bookmarked teams" }),
    });

    await expect(
      bookmarkedSection.locator(".team-card").filter({ hasText: TEAM }),
    ).toHaveCount(1);

    // Every card for the team changes together, in all sections.
    await cardButton(page, "Like").click();
    await expect(
      page.getByRole("button", { name: new RegExp(`^Like ${TEAM},`), pressed: true }),
    ).toHaveCount(0);

    // Removing the bookmark takes it out of the section.
    await cardButton(page, "Bookmark").click();
    await expect(cardButton(page, "Bookmark")).toHaveAttribute("aria-pressed", "false");
    await page.reload();
    await expect(
      bookmarkedSection.locator(".team-card").filter({ hasText: TEAM }),
    ).toHaveCount(0);
  } finally {
    await reset(page);
  }
});

test("cards show the top types on one row, then +N", async ({ page }) => {
  await page.goto("/u/demo_leon");

  // Charizard, Gyarados, and Togekiss are all part Flying.
  const types = page.getByRole("list", { name: `Types on ${TEAM}` });

  // The team has 10 types. Flying is shared, so it comes first; as many
  // more as fit on one row follow, and the rest are summed up as +N.
  const chips = types.getByRole("listitem");

  await expect(chips.first()).toHaveText("Flying ×3Flying, 3 Pokémon");
  await expect(chips.last()).toHaveText(/^\+\d+and \d+ more: /);

  const shownTypes = (await chips.count()) - 1;
  const more = Number((await chips.last().innerText()).match(/\+(\d+)/)[1]);

  expect(shownTypes + more).toBe(10);

  // One row: every chip sits at the same height.
  const tops = await chips.evaluateAll((items) => items.map((item) => item.offsetTop));

  expect(new Set(tops).size).toBe(1);
});

test("on your own teams the bookmark is just a count", async ({ page }) => {
  await signIn(page, "demo_leon@demo.brymon.local", "DemoPass123!");
  await page.goto("/u/demo_leon");

  const card = page.locator(".team-card").filter({ hasText: TEAM });

  // Your own teams are already in Saved Teams.
  await expect(card.getByRole("button", { name: /^Bookmark/ })).toHaveCount(0);
  await expect(card).toContainText(/\d+ bookmarks?/);
  await expect(card.getByRole("button", { name: /^Like/ })).toHaveCount(1);
});
