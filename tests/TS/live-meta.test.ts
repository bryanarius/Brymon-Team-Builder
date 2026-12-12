import { expect, test, vi } from "vitest";
import { fetchLiveMeta, heroMetaFromStats, type UsageStatsResponse } from "../../resources/ts/landing/live-meta";

const share = (name: string, value: number) => ({ name, share: value });

function stats(count: number): UsageStatsResponse {
  return {
    formatName: "OU",
    battles: 568176,
    pokemon: Array.from({ length: count }, (_, index) => ({
      name: index === 0 ? "Great Tusk" : `Pokémon ${index + 1}`,
      usage: 0.3 - index * 0.01,
      items: [share("Heavy-Duty Boots", 0.28), share("Leftovers", 0.2)],
      teraTypes: [share("Steel", 0.25)],
      moves: ["Headlong Rush", "Rapid Spin", "Ice Spinner", "Knock Off", "Stealth Rock"].map((move, i) =>
        share(move, 0.9 - i * 0.1),
      ),
    })),
  };
}

test("stats from /api/usage become the hero's data, like the server's", () => {
  const meta = heroMetaFromStats(stats(6));

  expect(meta?.live).toBe(true);
  expect(meta?.battles).toBe(568176);
  expect(meta?.pokemon).toHaveLength(6);
  expect(meta?.pokemon[0]).toEqual({
    name: "Great Tusk",
    usage: 0.3,
    item: "Heavy-Duty Boots",
    teraType: "Steel",
    // Top four moves, for the Meta row.
    moves: [share("Headlong Rush", 0.9), share("Rapid Spin", 0.8), share("Ice Spinner", 0.7), share("Knock Off", 0.6)],
  });
});

test("fewer than six Pokémon isn't enough for the hero", () => {
  expect(heroMetaFromStats(stats(5))).toBeNull();
});

test("only the top six are requested", async () => {
  const fetchFn = vi.fn(async () => new Response(JSON.stringify(stats(6)))) as unknown as typeof fetch;

  const meta = await fetchLiveMeta(fetchFn);

  expect(fetchFn).toHaveBeenCalledWith("/api/usage/gen9ou?top=6");
  expect(meta?.pokemon[0]?.name).toBe("Great Tusk");
});

test("if the stats are down, the showcase team stays", async () => {
  const unavailable = vi.fn(async () => new Response("{}", { status: 503 })) as unknown as typeof fetch;
  const offline = vi.fn(async () => {
    throw new TypeError("Failed to fetch");
  }) as unknown as typeof fetch;

  expect(await fetchLiveMeta(unavailable)).toBeNull();
  expect(await fetchLiveMeta(offline)).toBeNull();
});
