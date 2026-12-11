import { fetchMove, fetchPokemon, fetchType } from "./pokeapi";
import {
  analyzeTeamDefense,
  ATTACKING_TYPES,
  buildRecommendation,
  buildResistanceMap,
  buildTeamSummary,
  buildTypeMultiplierMap,
  computeRoleBalance,
  findTypeCoverage,
  groupTeamTypes,
  hiddenPowerType,
  listImmunities,
  listSharedWeaknesses,
  teamMoveNames,
  type Finding,
  type PokemonType,
  type RoleBalance,
  type TeamPokemon,
  type TypeCoverage,
  type TypeGroup,
} from "./team-analysis";

/*
|--------------------------------------------------------------------------
| Load Team Analysis
|--------------------------------------------------------------------------
|
| Fetches what the analysis needs from PokéAPI and runs the calculations,
| returning everything the panel renders as one plain object.
|
*/

export type ChartMember = {
  name: string;
  image: string;
  types: string[];
  ability: string;
};

export type Weakness = TypeGroup & { recommendation: string | null };

export type TeamAnalysisResult = {
  summary: Finding[];
  chartMembers: ChartMember[];
  weaknesses: Weakness[];
  immunities: TypeGroup[];
  teamTypes: TypeGroup[];
  coverage: TypeCoverage;
  roleBalance: RoleBalance;
};

/** `team` is the saved slots, in slot order. */
export async function loadTeamAnalysis(
  team: TeamPokemon[],
): Promise<TeamAnalysisResult> {
  const [details, allTypeData, moveTypeData] = await Promise.all([
    Promise.all(team.map((pokemon) => fetchPokemon(pokemon.pokemonApiId))),
    Promise.all(ATTACKING_TYPES.map(fetchType)),
    fetchMoveTypeData(team),
  ]);

  const defense = analyzeTeamDefense(buildTypeMultiplierMap(details, team));
  const resistanceMap = buildResistanceMap(allTypeData);
  const roleBalance = computeRoleBalance(details, team);

  return {
    summary: buildTeamSummary(defense, details, roleBalance.findings),
    chartMembers: details.map((pokemon, index) => ({
      name: formatPokemonDisplayName(pokemon.name),
      image:
        pokemon.sprites.other["official-artwork"].front_default ??
        pokemon.sprites.front_default ??
        "",
      types: pokemon.types.map((entry) => entry.type.name),
      ability: team[index]?.ability ?? "",
    })),
    weaknesses: listSharedWeaknesses(defense).map((group) => ({
      ...group,
      recommendation: buildRecommendation(
        group.type,
        resistanceMap[group.type as PokemonType],
      ),
    })),
    immunities: listImmunities(defense),
    teamTypes: groupTeamTypes(details),
    coverage: findTypeCoverage(moveTypeData),
    roleBalance,
  };
}

// PokéAPI's /type data for each type the team has a move of.
//
// A move PokéAPI can't find (or a failed request for one) is left out of
// type coverage rather than failing the whole analysis: moves only feed
// coverage, and one odd move once blanked the panel during a live demo.
async function fetchMoveTypeData(team: TeamPokemon[]) {
  const moveNames = teamMoveNames(team);
  const results = await Promise.allSettled(moveNames.map(fetchMoveType));
  const moveTypes = new Set<string>();

  results.forEach((result, index) => {
    if (result.status === "fulfilled") {
      moveTypes.add(result.value);
    } else {
      console.warn(
        `Type coverage leaves out ${moveNames[index]}:`,
        result.reason,
      );
    }
  });

  return Promise.all([...moveTypes].map(fetchType));
}

function fetchMoveType(moveName: string): Promise<string> {
  const hiddenPower = hiddenPowerType(moveName);

  if (hiddenPower) {
    return Promise.resolve(hiddenPower);
  }

  return fetchMove(moveName).then((move) => move.type.name);
}
