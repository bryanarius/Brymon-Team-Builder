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
    await expect(page.getByRole("link", { name: "Start Building", exact: true })).toBeVisible();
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

test("popular teams: guests see the counts, signed-in trainers get buttons", async ({
  page,
}) => {
  await page.goto("/");

  const popular = page.locator(".landing-popular");

  await popular.scrollIntoViewIfNeeded();
  await expect(popular.getByRole("heading", { name: "Popular with trainers" })).toBeVisible();
  await expect(popular.locator(".team-card")).toHaveCount(8);
  await expect(popular.getByRole("button")).toHaveCount(0);
  await expect(popular.getByRole("link", { name: /Join to like and bookmark teams/ })).toHaveAttribute(
    "href",
    "/register",
  );

  // Signed in, each card has a heart and a bookmark to press.
  await page.goto("/login");
  await page.getByLabel("Email address").fill("e2e@example.com");
  await page.getByLabel("Password").fill("TestPassword123!");
  await page.getByRole("button", { name: "Sign In" }).click();
  await expect(page).toHaveURL("/dashboard");
  await page.goto("/");

  await expect(popular.getByRole("button", { name: /^Like / })).toHaveCount(8);
  await expect(popular.getByRole("link", { name: /More on your dashboard/ })).toBeVisible();
});

test("on a phone, popular teams are one row you swipe through", async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();

  try {
    await page.goto("/");

    const list = page.locator(".landing-popular-list");

    await list.scrollIntoViewIfNeeded();

    // Layout positions (offsetTop), which the cards' entrance animation
    // doesn't move.
    const tops = await list.locator(".team-card").evaluateAll((cards) =>
      cards.map((card) => card.offsetTop),
    );

    // Side by side, not stacked, and wider than the screen.
    expect(new Set(tops).size).toBe(1);
    expect(await list.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
  } finally {
    await context.close();
  }
});

test("the page ends with a call to action, not the old status sections", async ({
  page,
}) => {
  await page.goto("/");

  // Replaced by the feature rows and this section.
  await expect(page.getByRole("heading", { name: "Build. Analyze. Share." })).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "Built, tested, and production-ready" }),
  ).toHaveCount(0);

  const cta = page.locator(".landing-cta");

  await cta.scrollIntoViewIfNeeded();
  await expect(cta.getByRole("heading", { name: "Your next team starts here." })).toBeVisible();
  await expect(cta.getByRole("link", { name: "Start building, it's free" })).toHaveAttribute(
    "href",
    "/register",
  );
  await expect(cta.locator(".landing-cta-sprite")).toHaveCount(6);

  // Signed in, it points to building and the dashboard instead.
  await page.goto("/login");
  await page.getByLabel("Email address").fill("e2e@example.com");
  await page.getByLabel("Password").fill("TestPassword123!");
  await page.getByRole("button", { name: "Sign In" }).click();
  await expect(page).toHaveURL("/dashboard");
  await page.goto("/");

  await expect(cta.getByRole("link", { name: "Build a team" })).toHaveAttribute("href", "/teambuilder");
  await expect(cta.getByRole("link", { name: "Go to your dashboard" })).toBeVisible();
});

test("with no cached stats on the server, the page fetches the live meta itself", async ({
  page,
}) => {
  // Load the home page as a freshly restarted server serves it: the
  // showcase team, marked not live (this happened on Render after every
  // restart). The embedded data is changed as the page is read, before the
  // island starts; rewriting the response instead makes Chrome block the
  // page's dev-server scripts as a cross-network request.
  await page.addInitScript(() => {
    new MutationObserver((_, observer) => {
      const data = document.getElementById("landing-hero-data");

      if (data && data.textContent) {
        const meta = JSON.parse(data.textContent);
        meta.live = false;
        meta.pokemon = ["Garchomp", "Dragapult", "Gholdengo", "Great Tusk", "Kingambit", "Corviknight"].map(
          (name) => ({ name, usage: null, item: null, teraType: null, moves: [] }),
        );
        data.textContent = JSON.stringify(meta);
        observer.disconnect();
      }
    }).observe(document, { childList: true, subtree: true, characterData: true });
  });

  const liveRequest = page.waitForRequest((request) => request.url().endsWith("/api/usage/gen9ou?top=6"));

  await page.goto("/");
  await liveRequest;

  // The showcase team is replaced by this month's, with usage numbers.
  const hero = page.locator(".landing-hero");

  await expect(hero.locator("figcaption")).toHaveText(/Top 6 in .+ this month/);
  await expect(hero.locator(".landing-meta-rank").first()).toHaveText("#1");
  await expect(hero.locator(".landing-meta-percent").first()).toContainText("%");
});
