/*
|--------------------------------------------------------------------------
| Showdown Sprites
|--------------------------------------------------------------------------
|
| Usage stats and @smogon/calc name Pokémon the way Showdown does ("Great
| Tusk", "Ogerpon-Wellspring"), so their sprites come from Showdown too.
| Shared by the landing page and the damage calculator. Same rules as
| getShowdownSpriteUrl() in public/js/meta.js.
|
*/

// Species whose own name contains a hyphen, so it doesn't mark a forme.
const HYPHENATED_SPECIES = [
  "ho-oh",
  "porygon-z",
  "jangmo-o",
  "hakamo-o",
  "kommo-o",
  "ting-lu",
  "chien-pao",
  "wo-chien",
  "chi-yu",
  "nidoran-f",
  "nidoran-m",
];

const toId = (value: string) => value.replace(/[^a-z0-9]/g, "");

/**
 * "Great Tusk" -> "greattusk", "Ogerpon-Wellspring" -> "ogerpon-wellspring",
 * "Urshifu-Rapid-Strike" -> "urshifu-rapidstrike", "Chi-Yu" -> "chiyu".
 */
export function showdownSpriteId(showdownName: string): string {
  const name = showdownName.toLowerCase();

  const species =
    HYPHENATED_SPECIES.find(
      (hyphenated) => name === hyphenated || name.startsWith(`${hyphenated}-`),
    ) ??
    name.split("-")[0] ??
    name;

  const forme = name.slice(species.length + 1);

  return forme ? `${toId(species)}-${toId(forme)}` : toId(species);
}

/** Pokémon HOME renders: large, centred, and transparent. */
export function showdownHomeSpriteUrl(showdownName: string): string {
  return `https://play.pokemonshowdown.com/sprites/home-centered/${showdownSpriteId(showdownName)}.png`;
}
