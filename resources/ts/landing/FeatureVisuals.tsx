import { domAnimation, LazyMotion, m, MotionConfig, type Variants } from "motion/react";
import type { ReactNode } from "react";
import {
  ATTACKING_TYPES,
  buildTypeMultiplierMap,
  formatTypeName,
  type PokemonType,
} from "../analysis/team-analysis";
import type { HeroPokemon } from "./HeroMetaTeam";
import { DEMO_TEAM, type DemoPokemon } from "./showdown-demo";
import { showdownHomeSpriteUrl } from "../showdown-sprites";

/*
|--------------------------------------------------------------------------
| Feature Row Visuals
|--------------------------------------------------------------------------
|
| A small, real piece of each spotlight feature on the landing page. Each
| plays once when it scrolls into view (whileInView). The numbers are real:
| the chart uses the same type chart as team analysis, the damage ranges
| are the calculator's sample matchup, and the moves are this month's.
|
*/

const VIEWPORT = { once: true, amount: 0.4 } as const;

function Visual({ children, label }: { children: ReactNode; label: string }) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <figure className="feature-visual">
          <figcaption className="visually-hidden">{label}</figcaption>
          {children}
        </figure>
      </MotionConfig>
    </LazyMotion>
  );
}

/* ----------------------------- Team Analysis ----------------------------- */

// The attacking types worth showing for the demo team: its weak spots and
// its immunities.
const CHART_TYPES: PokemonType[] = ["fire", "ground", "fighting", "ice", "water", "electric"];

export function multiplierLabel(multiplier: number): string {
  if (multiplier === 0) return "0";
  if (multiplier === 0.25) return "¼";
  if (multiplier === 0.5) return "½";
  if (multiplier === 1) return "";

  return `${multiplier}×`;
}

function multiplierClass(multiplier: number): string {
  if (multiplier === 0) return "is-immune";
  if (multiplier < 1) return "is-resist";
  if (multiplier > 1) return "is-weak";

  return "is-neutral";
}

const chartRows: Variants = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.09 } },
};

const chartCell: Variants = {
  hidden: { opacity: 0, scale: 0.6 },
  shown: { opacity: 1, scale: 1, transition: { type: "spring", stiffness: 420, damping: 24 } },
};

export function AnalysisVisual({ team = DEMO_TEAM }: { team?: DemoPokemon[] }) {
  const multipliers = buildTypeMultiplierMap(
    team.map((pokemon, index) => ({
      id: index,
      name: pokemon.name,
      types: pokemon.types.map((name) => ({ type: { name } })),
      stats: [],
    })),
    team.map((pokemon, index) => ({ pokemonApiId: index, ability: pokemon.ability })),
  );

  return (
    <Visual label="A defensive coverage chart: how hard each type hits each Pokémon on a sample team.">
      <div className="feature-visual-panel" aria-hidden="true">
        <p className="feature-visual-title">Defensive Coverage</p>

        <m.table
          className="feature-chart"
          variants={chartRows}
          initial="hidden"
          whileInView="shown"
          viewport={VIEWPORT}
        >
          <thead>
            <tr>
              <th />
              {team.map((pokemon) => (
                <th key={pokemon.name}>
                  <img src={showdownHomeSpriteUrl(pokemon.name)} alt="" width={34} height={34} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {CHART_TYPES.filter((type) => ATTACKING_TYPES.includes(type)).map((type) => (
              <m.tr key={type} variants={chartRows}>
                <th>
                  <span className={`pokemon-type-badge pokemon-type-${type}`}>
                    {formatTypeName(type)}
                  </span>
                </th>
                {multipliers.map(({ name, multiplierMap }) => (
                  <m.td
                    key={name}
                    className={multiplierClass(multiplierMap[type])}
                    variants={chartCell}
                  >
                    {multiplierLabel(multiplierMap[type])}
                  </m.td>
                ))}
              </m.tr>
            ))}
          </tbody>
        </m.table>
      </div>
    </Visual>
  );
}

/* ---------------------------- Damage Calculator --------------------------- */

// The calculator's sample matchup, as /calc shows it (tests/E2E/damage-calc.spec.js).
// Copied from the page, verdicts included; update both if the sample changes.
export const SAMPLE_RESULTS = [
  { move: "Headlong Rush", min: 108.9, max: 128.2, verdict: "Guaranteed OHKO" },
  { move: "Close Combat", min: 217.8, max: 256.4, verdict: "Guaranteed OHKO" },
  { move: "Ice Spinner", min: 12.1, max: 14.3, verdict: "Not a KO" },
  { move: "Knock Off", min: 14.6, max: 17.3, verdict: "Possible 6HKO" },
];

export function CalcVisual() {
  return (
    <Visual label="Damage calculator results for Great Tusk attacking Kingambit.">
      <div className="feature-visual-panel" aria-hidden="true">
        <div className="feature-calc-matchup">
          <img src={showdownHomeSpriteUrl("Great Tusk")} alt="" width={52} height={52} />
          <span>
            <strong>Great Tusk</strong> attacking <strong>Kingambit</strong>
          </span>
          <img src={showdownHomeSpriteUrl("Kingambit")} alt="" width={52} height={52} />
        </div>

        <ul className="feature-calc-results">
          {SAMPLE_RESULTS.map((result, index) => {
            const ko = result.min >= 100;

            return (
              <li key={result.move} className={ko ? "is-ko" : ""}>
                <div className="feature-calc-line">
                  <span className="feature-calc-move">{result.move}</span>
                  <span className="feature-calc-range">
                    {result.min}% – {result.max}%
                  </span>
                </div>
                <span className="feature-calc-bar">
                  <m.span
                    className="feature-calc-bar-fill"
                    initial={{ scaleX: 0 }}
                    whileInView={{ scaleX: Math.min(result.max, 100) / 100 }}
                    viewport={VIEWPORT}
                    transition={{ duration: 0.8, delay: 0.15 + index * 0.12, ease: "easeOut" }}
                  />
                </span>
                <span className="feature-calc-verdict">{result.verdict}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </Visual>
  );
}

/* ------------------------------- Meta Stats ------------------------------- */

export function MetaVisual({ pokemon }: { pokemon: HeroPokemon | null }) {
  const moves = pokemon?.moves ?? [];

  if (!pokemon || pokemon.usage === null || moves.length === 0) {
    // No cached stats yet: point to the Meta page instead of making numbers up.
    return (
      <Visual label="The Meta page shows the most-used Pokémon and their sets.">
        <div className="feature-visual-panel feature-meta-empty">
          <p>This month's usage stats are on the <a href="/meta">Meta page</a>.</p>
        </div>
      </Visual>
    );
  }

  return (
    <Visual
      label={`${pokemon.name} is on ${(pokemon.usage * 100).toFixed(1)}% of teams this month. Its most-used moves: ${moves
        .map((move) => `${move.name} ${(move.share * 100).toFixed(0)}%`)
        .join(", ")}.`}
    >
      <div className="feature-visual-panel" aria-hidden="true">
        <div className="feature-meta-header">
          <m.img
            src={showdownHomeSpriteUrl(pokemon.name)}
            alt=""
            width={72}
            height={72}
            initial={{ opacity: 0, x: -16 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={VIEWPORT}
          />
          <div>
            <p className="feature-meta-rank">#1 this month</p>
            <p className="feature-meta-name">{pokemon.name}</p>
            <p className="feature-meta-usage">on {(pokemon.usage * 100).toFixed(1)}% of teams</p>
          </div>
        </div>

        <p className="feature-visual-title">Most-used moves</p>
        <ul className="feature-meta-moves">
          {moves.map((move, index) => (
            <li key={move.name}>
              <span className="feature-meta-move">{move.name}</span>
              <span className="feature-meta-bar">
                <m.span
                  className="feature-meta-bar-fill"
                  initial={{ scaleX: 0 }}
                  whileInView={{ scaleX: move.share }}
                  viewport={VIEWPORT}
                  transition={{ duration: 0.8, delay: 0.2 + index * 0.1, ease: "easeOut" }}
                />
              </span>
              <span className="feature-meta-share">{(move.share * 100).toFixed(0)}%</span>
            </li>
          ))}
        </ul>
      </div>
    </Visual>
  );
}

/* --------------------------------- Social --------------------------------- */

export function SocialVisual({ team = DEMO_TEAM }: { team?: DemoPokemon[] }) {
  return (
    <Visual label="A shared team card being liked and bookmarked, and a notification that someone liked your team.">
      <div className="feature-social" aria-hidden="true">
        <div className="feature-visual-panel feature-social-card">
          <div className="feature-social-sprites">
            {team.map((pokemon) => (
              <img key={pokemon.name} src={showdownHomeSpriteUrl(pokemon.name)} alt="" width={48} height={48} />
            ))}
          </div>
          <p className="feature-social-name">Steel Core Balance</p>
          <div className="feature-social-footer">
            <span>6 Pokémon</span>
            <span className="feature-social-actions">
              <SocialCount icon="fa-heart" className="is-like" from={41} delay={0.5} />
              <SocialCount icon="fa-bookmark" className="is-bookmark" from={12} delay={0.9} />
            </span>
          </div>
        </div>

        <m.div
          className="feature-social-toast"
          initial={{ opacity: 0, y: 16, scale: 0.96 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={VIEWPORT}
          transition={{ delay: 1.4, type: "spring", stiffness: 300, damping: 22 }}
        >
          <i className="fa-solid fa-heart" />
          <span>
            <strong>Alex</strong> liked your team <strong>Steel Core Balance</strong>
          </span>
        </m.div>
      </div>
    </Visual>
  );
}

/** A heart or bookmark that fills and counts up by one once in view. */
function SocialCount({ icon, className, from, delay }: { icon: string; className: string; from: number; delay: number }) {
  return (
    <m.span
      className={`feature-social-count ${className}`}
      initial="before"
      whileInView="after"
      viewport={VIEWPORT}
    >
      <m.i
        className={`fa-solid ${icon}`}
        variants={{
          before: { scale: 1, opacity: 0.45 },
          after: { scale: [1, 1.45, 1], opacity: 1, transition: { delay, duration: 0.45 } },
        }}
      />
      <span className="feature-social-number">
        <m.span variants={{ before: { opacity: 1 }, after: { opacity: 0, transition: { delay } } }}>
          {from}
        </m.span>
        <m.span
          variants={{ before: { opacity: 0, y: 8 }, after: { opacity: 1, y: 0, transition: { delay } } }}
        >
          {from + 1}
        </m.span>
      </span>
    </m.span>
  );
}
