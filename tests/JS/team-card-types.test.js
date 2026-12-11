const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

// team-card-types.js is a plain browser script; load it like a <script> tag.
const context = vm.createContext({
  document: { addEventListener() {} },
});

vm.runInContext(
  fs.readFileSync(
    path.join(__dirname, "../../public/js/team-card-types.js"),
    "utf8",
  ),
  context,
);

const { buildTypeIndex, teamTypeSummary, teamTypeChips, loadTypeIndex } = vm.runInContext(
  "({ buildTypeIndex, teamTypeSummary, teamTypeChips, loadTypeIndex })",
  context,
);

// Plain copies: deepEqual treats the vm context's objects as foreign.
const plain = (value) => JSON.parse(JSON.stringify(value));

function typeList(name, entries) {
  return {
    name,
    pokemon: entries.map(([id, slot]) => ({
      slot,
      pokemon: { url: `https://pokeapi.co/api/v2/pokemon/${id}/` },
    })),
  };
}

const TYPE_LISTS = [
  // Flying comes first in the responses, but is Charizard's second type.
  typeList("flying", [[6, 2], [130, 2]]),
  typeList("fire", [[6, 1]]),
  typeList("water", [[130, 1]]),
  typeList("dragon", [[445, 1]]),
  typeList("ground", [[445, 2]]),
];

test("the index lists each Pokémon's types, primary first", () => {
  assert.deepEqual(plain(buildTypeIndex(TYPE_LISTS)), {
    6: ["fire", "flying"],
    130: ["water", "flying"],
    445: ["dragon", "ground"],
  });
});

test("a team's types are most common first, with counts", () => {
  const index = buildTypeIndex(TYPE_LISTS);

  assert.deepEqual(plain(teamTypeSummary([6, 130, 445], index)), [
    { type: "flying", count: 2 },
    // Ties keep the order they first appear in the team.
    { type: "fire", count: 1 },
    { type: "water", count: 1 },
    { type: "dragon", count: 1 },
    { type: "ground", count: 1 },
  ]);
});

test("Pokémon missing from the index are skipped", () => {
  assert.deepEqual(
    plain(teamTypeSummary([6, 99999], buildTypeIndex(TYPE_LISTS))),
    [
      { type: "fire", count: 1 },
      { type: "flying", count: 1 },
    ],
  );
});

function memoryStorage() {
  const items = new Map();

  return {
    getItem: (key) => (items.has(key) ? items.get(key) : null),
    setItem: (key, value) => items.set(key, String(value)),
  };
}

test("the index is fetched once, then read from storage for a week", async () => {
  const storage = memoryStorage();
  let requests = 0;
  const fetchJson = async (url) => {
    requests++;
    const name = url.split("/").pop();

    return TYPE_LISTS.find((list) => list.name === name) ?? typeList(name, []);
  };

  const day = 24 * 60 * 60 * 1000;

  await loadTypeIndex(storage, fetchJson, 0);
  assert.equal(requests, 18);

  const stored = await loadTypeIndex(storage, fetchJson, 6 * day);
  assert.equal(requests, 18);
  assert.deepEqual(plain(stored[6]), ["fire", "flying"]);

  // After a week it's fetched again.
  await loadTypeIndex(storage, fetchJson, 8 * day);
  assert.equal(requests, 36);
});

const summary = (pairs) => pairs.map(([type, count]) => ({ type, count }));

test("cards show the top three types, then +N for the rest", () => {
  assert.deepEqual(
    plain(
      teamTypeChips(
        summary([["flying", 3], ["fire", 1], ["water", 1], ["dragon", 1], ["rock", 1]]),
      ),
    ),
    [
      { kind: "type", type: "flying", count: 3 },
      { kind: "type", type: "fire", count: 1 },
      { kind: "type", type: "water", count: 1 },
      { kind: "more", count: 2, types: ["dragon", "rock"] },
    ],
  );
});

test("a team with no shared types gets the same shape", () => {
  const chips = plain(
    teamTypeChips(summary([["dragon", 1], ["ground", 1], ["ghost", 1], ["dark", 1]])),
  );

  assert.deepEqual(chips.map((chip) => chip.type ?? `+${chip.count}`), [
    "dragon",
    "ground",
    "ghost",
    "+1",
  ]);
});

test("fewer chips when the card is narrow; the rest go into +N", () => {
  assert.deepEqual(
    plain(teamTypeChips(summary([["ground", 3], ["steel", 2], ["dragon", 2], ["rock", 2]]), 2)),
    [
      { kind: "type", type: "ground", count: 3 },
      { kind: "type", type: "steel", count: 2 },
      { kind: "more", count: 2, types: ["dragon", "rock"] },
    ],
  );
});

test("no +N when every type fits, and nothing for an empty team", () => {
  assert.deepEqual(plain(teamTypeChips(summary([["dragon", 6]]))), [
    { kind: "type", type: "dragon", count: 6 },
  ]);
  assert.deepEqual(plain(teamTypeChips([])), []);
});
