import { expect, test } from "vitest";
import { showdownHomeSpriteUrl, showdownSpriteId } from "../../resources/ts/landing/showdown-sprites";

test("Showdown names become sprite ids", () => {
  expect(showdownSpriteId("Great Tusk")).toBe("greattusk");
  expect(showdownSpriteId("Ogerpon-Wellspring")).toBe("ogerpon-wellspring");
  expect(showdownSpriteId("Urshifu-Rapid-Strike")).toBe("urshifu-rapidstrike");
  expect(showdownSpriteId("Farfetch’d")).toBe("farfetchd");
});

test("species with a hyphen in their own name keep it as one word", () => {
  expect(showdownSpriteId("Chi-Yu")).toBe("chiyu");
  expect(showdownSpriteId("Ho-Oh")).toBe("hooh");
  expect(showdownSpriteId("Porygon-Z")).toBe("porygonz");
  expect(showdownSpriteId("Kommo-o-Totem")).toBe("kommoo-totem");
});

test("sprites come from Showdown's Pokémon HOME renders", () => {
  expect(showdownHomeSpriteUrl("Kingambit")).toBe(
    "https://play.pokemonshowdown.com/sprites/home-centered/kingambit.png",
  );
});
