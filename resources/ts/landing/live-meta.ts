import type { HeroMeta } from "./HeroMetaTeam";

/*
|--------------------------------------------------------------------------
| Live Meta, Fetched By The Browser
|--------------------------------------------------------------------------
|
| The home page reads usage stats from the server's cache only, so it never
| waits on the multi-megabyte download. On Render that cache is wiped on
| every restart (and the free plan restarts after sleeping), so it's often
| empty and the page falls back to a showcase team. When that happens the
| browser fetches the top six itself, which also refills the server's
| cache for the next visitor.
|
*/

type UsageEntry = { name: string; share: number };

export type UsageStatsResponse = {
  formatName: string;
  battles: number;
  pokemon: {
    name: string;
    usage: number;
    items?: UsageEntry[];
    teraTypes?: UsageEntry[];
    moves?: UsageEntry[];
  }[];
};

/** The same shape PageController::heroMeta() sends, from /api/usage. */
export function heroMetaFromStats(stats: UsageStatsResponse): HeroMeta | null {
  const top = stats.pokemon.slice(0, 6);

  if (top.length < 6) {
    return null;
  }

  return {
    live: true,
    formatName: stats.formatName,
    battles: stats.battles,
    pokemon: top.map((entry) => ({
      name: entry.name,
      usage: entry.usage,
      item: entry.items?.[0]?.name ?? null,
      teraType: entry.teraTypes?.[0]?.name ?? null,
      moves: (entry.moves ?? []).slice(0, 4).map(({ name, share }) => ({ name, share })),
    })),
  };
}

/** This month's OU top six, or null if the stats can't be had right now. */
export async function fetchLiveMeta(fetchFn: typeof fetch = fetch): Promise<HeroMeta | null> {
  try {
    const response = await fetchFn("/api/usage/gen9ou?top=6");

    if (!response.ok) {
      return null;
    }

    return heroMetaFromStats((await response.json()) as UsageStatsResponse);
  } catch {
    return null;
  }
}
