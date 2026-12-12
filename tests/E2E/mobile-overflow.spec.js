const { test, expect } = require("@playwright/test");

/*
 * No page may be wider than a phone screen: if anything pokes past the
 * edge, the whole page can be dragged sideways. Found on the home page
 * (the popular teams row, twice: its edge-to-edge margins, then hidden
 * screen-reader text inside its cards) and, at 320px, the signed-in
 * header and follower rows.
 */

const GUEST_PAGES = ["/", "/about", "/login", "/register", "/pokedex", "/meta", "/calc", "/trainers", "/u/demo_leon"];
const SIGNED_IN_PAGES = ["/dashboard", "/teams", "/teambuilder", "/notifications", "/u/demo_leon/followers"];

// Scroll down the whole page first, like a visitor: some content only
// appears on the way (animations, and type chips that load from PokéAPI).
// The home page's overflow came from type chips in the popular teams row.
async function overflow(page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 400) {
      window.scrollTo(0, y);
      await new Promise((resolve) => setTimeout(resolve, 60));
    }
  });
  await page.waitForTimeout(1200);

  return page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
}

for (const width of [320, 390]) {
  test(`no page scrolls sideways at ${width}px`, async ({ browser }) => {
    test.setTimeout(150_000);

    const context = await browser.newContext({
      viewport: { width, height: 800 },
      isMobile: true,
      hasTouch: true,
    });
    const page = await context.newPage();

    try {
      for (const url of GUEST_PAGES) {
        await page.goto(url, { waitUntil: "networkidle" });
        expect(await overflow(page), `${url} at ${width}px`).toBe(0);
      }

      await page.goto("/login");
      await page.getByLabel("Email address").fill("e2e@example.com");
      await page.getByLabel("Password").fill("TestPassword123!");
      await page.getByRole("button", { name: "Sign In" }).click();
      await expect(page).toHaveURL("/dashboard");

      for (const url of SIGNED_IN_PAGES) {
        await page.goto(url, { waitUntil: "networkidle" });
        expect(await overflow(page), `${url} at ${width}px (signed in)`).toBe(0);
      }
    } finally {
      await context.close();
    }
  });
}
