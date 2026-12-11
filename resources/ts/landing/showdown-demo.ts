import {
  analyzeTeamDefense,
  buildTypeMultiplierMap,
  listImmunities,
  listSharedWeaknesses,
  type PokeApiPokemon,
  type TypeGroup,
} from "../analysis/team-analysis";

/*
|--------------------------------------------------------------------------
| "Paste From Showdown" Demo Data
|--------------------------------------------------------------------------
|
| A fixed sample team for the landing page demo: its Showdown export, and
| each member's types so the readout can be worked out without PokéAPI.
| The readout uses the same analysis code as real saved teams.
|
*/

export type DemoPokemon = {
  /** Showdown's name, for the sprite. */
  name: string;
  types: string[];
  ability: string;
};

export const DEMO_TEAM: DemoPokemon[] = [
  { name: "Great Tusk", types: ["ground", "fighting"], ability: "protosynthesis" },
  { name: "Gholdengo", types: ["steel", "ghost"], ability: "good-as-gold" },
  { name: "Kingambit", types: ["dark", "steel"], ability: "supreme-overlord" },
  { name: "Dragapult", types: ["dragon", "ghost"], ability: "infiltrator" },
  { name: "Ogerpon-Wellspring", types: ["grass", "water"], ability: "water-absorb" },
  { name: "Corviknight", types: ["flying", "steel"], ability: "pressure" },
];

export const DEMO_PASTE = `Great Tusk @ Heavy-Duty Boots
Ability: Protosynthesis
Tera Type: Steel
EVs: 252 Atk / 4 SpD / 252 Spe
Jolly Nature
- Headlong Rush
- Ice Spinner
- Rapid Spin
- Knock Off

Gholdengo @ Air Balloon
Ability: Good as Gold
Tera Type: Fairy
EVs: 252 SpA / 4 SpD / 252 Spe
Timid Nature
- Make It Rain
- Shadow Ball
- Nasty Plot
- Recover

Kingambit @ Leftovers
Ability: Supreme Overlord
Tera Type: Ghost
EVs: 252 HP / 252 Atk / 4 SpD
Adamant Nature
- Kowtow Cleave
- Sucker Punch
- Iron Head
- Swords Dance

Dragapult @ Choice Specs
Ability: Infiltrator
Tera Type: Ghost
EVs: 252 SpA / 4 SpD / 252 Spe
Timid Nature
- Draco Meteor
- Shadow Ball
- Flamethrower
- U-turn

Ogerpon-Wellspring @ Wellspring Mask
Ability: Water Absorb
Tera Type: Water
EVs: 252 Atk / 4 SpD / 252 Spe
Jolly Nature
- Ivy Cudgel
- Horn Leech
- Knock Off
- Swords Dance

Corviknight @ Leftovers
Ability: Pressure
Tera Type: Dragon
EVs: 252 HP / 168 Def / 88 SpD
Impish Nature
- Brave Bird
- U-turn
- Defog
- Roost`;

export type DemoReadout = {
  /** The worst shared weakness: the type that hits the most of the team. */
  topWeakness: TypeGroup | null;
  /** Types at least one team member is immune to. */
  immunities: string[];
};

/** The readout under the imported team, from the real analysis code. */
export function analyzeDemoTeam(team: DemoPokemon[]): DemoReadout {
  const details: PokeApiPokemon[] = team.map((pokemon, index) => ({
    id: index,
    name: pokemon.name,
    types: pokemon.types.map((name) => ({ type: { name } })),
    stats: [],
  }));

  const defense = analyzeTeamDefense(
    buildTypeMultiplierMap(
      details,
      team.map((pokemon, index) => ({ pokemonApiId: index, ability: pokemon.ability })),
    ),
  );

  return {
    topWeakness: listSharedWeaknesses(defense)[0] ?? null,
    immunities: listImmunities(defense).map((group) => group.type),
  };
}
