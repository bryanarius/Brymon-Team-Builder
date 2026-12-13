"use strict";

/*
 * Type chips on team cards (app/Views/teams/_card.php): the types the
 * team's Pokémon share, most common first, kept to one row (see
 * teamTypeChips).
 *
 * Like the Pokédex, types come from PokéAPI's 18 /type lists (each lists
 * every Pokémon of that type, forms included) instead of one request per
 * Pokémon. The resulting map is kept in localStorage for a week, so most
 * page loads make no requests at all.
 */

const TEAM_CARD_TYPE_NAMES = [
  "normal", "fire", "water", "electric", "grass", "ice",
  "fighting", "poison", "ground", "flying", "psychic", "bug",
  "rock", "ghost", "dragon", "dark", "steel", "fairy",
];

const TYPE_INDEX_STORAGE_KEY = "brymon:pokemon-types:v1";
const TYPE_INDEX_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * PokéAPI /type responses -> { [pokemonId]: ["fire", "flying"] }, primary
 * type first (PokéAPI's slot 1).
 */
function buildTypeIndex(typeResponses) {
  const slots = {};

  typeResponses.forEach((typeData) => {
    typeData.pokemon.forEach(({ slot, pokemon }) => {
      const id = Number(pokemon.url.match(/\/pokemon\/(\d+)\/?$/)?.[1]);

      if (id) {
        slots[id] = slots[id] ?? [];
        slots[id][slot - 1] = typeData.name;
      }
    });
  });

  return Object.fromEntries(
    Object.entries(slots).map(([id, types]) => [id, types.filter(Boolean)]),
  );
}

/**
 * The team's types, most common first; ties keep the order they first
 * appear in the team. Pokémon missing from the index are skipped.
 */
function teamTypeSummary(pokemonIds, typeIndex) {
  const counts = new Map();

  pokemonIds.forEach((id) => {
    (typeIndex[id] ?? []).forEach((type) => {
      counts.set(type, (counts.get(type) ?? 0) + 1);
    });
  });

  return [...counts.entries()]
    .map(([type, count], order) => ({ type, count, order }))
    .sort((a, b) => b.count - a.count || a.order - b.order)
    .map(({ type, count }) => ({ type, count }));
}

const MAX_TYPE_CHIPS = 3;

/**
 * What the card shows: the team's top types (shared ones first, since the
 * summary is most common first), then "+N" for the rest. Every card has
 * the same shape. Showing every type made busy teams a wall of chips that
 * just repeated the sprites above them.
 */
function teamTypeChips(summary, maxTypes = MAX_TYPE_CHIPS) {
  const shown = summary.slice(0, maxTypes);
  const rest = summary.slice(shown.length).map(({ type }) => type);
  const chips = shown.map(({ type, count }) => ({ kind: "type", type, count }));

  return rest.length > 0
    ? [...chips, { kind: "more", count: rest.length, types: rest }]
    : chips;
}

function readStoredTypeIndex(storage, now) {
  try {
    const stored = JSON.parse(storage.getItem(TYPE_INDEX_STORAGE_KEY));

    if (stored && now - stored.savedAt < TYPE_INDEX_MAX_AGE_MS) {
      return stored.index;
    }
  } catch {
    // Missing, corrupt, or storage blocked: fetch it again.
  }

  return null;
}

async function loadTypeIndex(storage, fetchJson, now) {
  const stored = readStoredTypeIndex(storage, now);

  if (stored) {
    return stored;
  }

  const index = buildTypeIndex(
    await Promise.all(
      TEAM_CARD_TYPE_NAMES.map((name) =>
        fetchJson(`https://pokeapi.co/api/v2/type/${name}`),
      ),
    ),
  );

  try {
    storage.setItem(
      TYPE_INDEX_STORAGE_KEY,
      JSON.stringify({ savedAt: now, index }),
    );
  } catch {
    // Storage full or blocked: it works, it just fetches again next time.
  }

  return index;
}

const typeLabel = (type) => type.charAt(0).toUpperCase() + type.slice(1);

// Visible text, plus different wording for screen readers.
function chipText(item, visible, spoken) {
  const shown = document.createElement("span");
  const read = document.createElement("span");

  shown.setAttribute("aria-hidden", "true");
  shown.textContent = visible;
  read.className = "visually-hidden";
  read.textContent = spoken;
  item.append(shown, read);
}

function renderTeamCardTypes(list, chips) {
  list.replaceChildren(
    ...chips.map((chip) => {
      const item = document.createElement("li");

      if (chip.kind === "type" && chip.count > 1) {
        item.className = `pokemon-type-badge pokemon-type-${chip.type}`;
        chipText(
          item,
          `${typeLabel(chip.type)} ×${chip.count}`,
          `${typeLabel(chip.type)}, ${chip.count} Pokémon`,
        );
      } else if (chip.kind === "type") {
        item.className = `pokemon-type-badge pokemon-type-${chip.type}`;
        item.textContent = typeLabel(chip.type);
      } else {
        const names = chip.types.map(typeLabel).join(", ");

        item.className = "pokemon-type-badge team-card-type-more";
        item.title = names;
        chipText(item, `+${chip.count}`, `and ${chip.count} more: ${names}`);
      }

      return item;
    }),
  );

  list.hidden = chips.length === 0;
}

// True when the chips wrapped onto a second row.
function chipsWrap(list) {
  const items = list.children;

  return (
    items.length > 1 &&
    items[items.length - 1].offsetTop > items[0].offsetTop
  );
}

/**
 * As many top types as fit on one row of this card (up to three), with
 * the rest in "+N". Wide cards show three, narrow ones two or one.
 */
function renderTeamCardTypesInOneRow(list, summary) {
  for (let maxTypes = MAX_TYPE_CHIPS; maxTypes >= 1; maxTypes--) {
    renderTeamCardTypes(list, teamTypeChips(summary, maxTypes));

    if (!chipsWrap(list)) {
      return;
    }
  }
}

// One type index per page view, shared by every call below.
let pageTypeIndex = null;

function loadPageTypeIndex() {
  if (pageTypeIndex) {
    return pageTypeIndex;
  }

  let storage;

  try {
    storage = window.localStorage;
  } catch {
    storage = { getItem: () => null, setItem() {} };
  }

  pageTypeIndex = loadTypeIndex(
    storage,
    async (url) => {
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`PokéAPI ${response.status} for ${url}`);
      }

      return response.json();
    },
    Date.now(),
  ).catch((error) => {
    // Let a later call try again.
    pageTypeIndex = null;
    throw error;
  });

  return pageTypeIndex;
}

/**
 * Fills in the type chips of every card under root that doesn't have them
 * yet: on page load, and for cards added later (dashboard-rows.js).
 */
async function renderTeamCardTypesIn(root) {
  const lists = [...root.querySelectorAll("[data-team-card-types]")].filter(
    (list) => !list.dataset.teamCardTypesRendered,
  );

  if (lists.length === 0) {
    return;
  }

  lists.forEach((list) => {
    list.dataset.teamCardTypesRendered = "1";
  });

  try {
    const typeIndex = await loadPageTypeIndex();

    lists.forEach((list) => {
      renderTeamCardTypesInOneRow(
        list,
        teamTypeSummary(JSON.parse(list.dataset.teamCardTypes), typeIndex),
      );
    });
  } catch (error) {
    // The chips are extra: without them the cards still work.
    console.warn("Team card types unavailable:", error);
  }
}

if (typeof window !== "undefined") {
  window.BrymonTeamCardTypes = { renderIn: renderTeamCardTypesIn };
}

document.addEventListener("DOMContentLoaded", () => {
  renderTeamCardTypesIn(document);
});
