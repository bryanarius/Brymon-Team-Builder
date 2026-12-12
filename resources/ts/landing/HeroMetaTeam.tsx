import {
  domAnimation,
  LazyMotion,
  m,
  MotionConfig,
  useMotionValue,
  useSpring,
  useTransform,
  type Variants,
} from "motion/react";
import { useState, type PointerEvent } from "react";
import { showdownHomeSpriteUrl } from "../showdown-sprites";

/*
|--------------------------------------------------------------------------
| Hero: This Month's Meta Team
|--------------------------------------------------------------------------
|
| The six most-used Pokémon in OU, from the usage stats the server already
| caches, as cards that spring in one after another. Each sprite floats
| gently, usage bars fill, and cards tilt toward the pointer. With "reduce
| motion" on, MotionConfig skips the movement and keeps the fades.
|
*/

export type HeroPokemon = {
  name: string;
  usage: number | null;
  item: string | null;
  teraType: string | null;
  /** Most-used moves, for the Meta Usage Stats row. */
  moves?: { name: string; share: number }[];
};

export type HeroMeta = {
  live: boolean;
  formatName: string;
  battles: number;
  pokemon: HeroPokemon[];
};

const list: Variants = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.09, delayChildren: 0.15 } },
};

const card: Variants = {
  hidden: { opacity: 0, y: 28, scale: 0.9 },
  shown: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: "spring", stiffness: 260, damping: 22 },
  },
};

const compactNumber = new Intl.NumberFormat("en", {
  notation: "compact",
  maximumFractionDigits: 1,
});

export function HeroMetaTeam({ meta }: { meta: HeroMeta }) {
  const topUsage = Math.max(...meta.pokemon.map((pokemon) => pokemon.usage ?? 0), 0);

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <figure className="landing-hero">
          <div className="landing-hero-glow" aria-hidden="true" />

          <m.figcaption
            className="landing-hero-label"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <span className="landing-hero-live-dot" aria-hidden="true" />
            {meta.live
              ? `Top 6 in ${meta.formatName} this month`
              : "Build a team like this one"}
            {meta.live && meta.battles > 0 && (
              <span className="landing-hero-battles">
                {" "}
                · {compactNumber.format(meta.battles)} battles
              </span>
            )}
          </m.figcaption>

          <m.ol
            className="landing-hero-grid"
            variants={list}
            initial="hidden"
            animate="shown"
          >
            {meta.pokemon.map((pokemon, index) => (
              <MetaCard
                key={pokemon.name}
                pokemon={pokemon}
                rank={meta.live ? index + 1 : null}
                barWidth={
                  pokemon.usage !== null && topUsage > 0
                    ? pokemon.usage / topUsage
                    : null
                }
                floatDelay={index * 0.35}
              />
            ))}
          </m.ol>
        </figure>
      </MotionConfig>
    </LazyMotion>
  );
}

type MetaCardProps = {
  pokemon: HeroPokemon;
  rank: number | null;
  barWidth: number | null;
  floatDelay: number;
};

function MetaCard({ pokemon, rank, barWidth, floatDelay }: MetaCardProps) {
  const [spriteFailed, setSpriteFailed] = useState(false);

  // Tilt toward the pointer: -0.5..0.5 across the card, eased by a spring.
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const springX = useSpring(pointerX, { stiffness: 200, damping: 18 });
  const springY = useSpring(pointerY, { stiffness: 200, damping: 18 });
  const rotateY = useTransform(springX, [-0.5, 0.5], [-10, 10]);
  const rotateX = useTransform(springY, [-0.5, 0.5], [10, -10]);

  function tilt(event: PointerEvent<HTMLLIElement>) {
    const box = event.currentTarget.getBoundingClientRect();

    pointerX.set((event.clientX - box.left) / box.width - 0.5);
    pointerY.set((event.clientY - box.top) / box.height - 0.5);
  }

  function resetTilt() {
    pointerX.set(0);
    pointerY.set(0);
  }

  return (
    <m.li
      className="landing-meta-card"
      variants={card}
      style={{ rotateX, rotateY, transformPerspective: 700 }}
      whileHover={{ y: -6 }}
      onPointerMove={tilt}
      onPointerLeave={resetTilt}
    >
      {rank !== null && <span className="landing-meta-rank">#{rank}</span>}

      <div className="landing-meta-sprite-box">
        {!spriteFailed && (
          <m.img
            className="landing-meta-sprite"
            src={showdownHomeSpriteUrl(pokemon.name)}
            alt=""
            width={96}
            height={96}
            draggable={false}
            onError={() => setSpriteFailed(true)}
            animate={{ y: [0, -7, 0] }}
            transition={{
              duration: 3.2,
              delay: floatDelay,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
        )}
      </div>

      <p className="landing-meta-name">{pokemon.name}</p>

      {barWidth !== null && pokemon.usage !== null && (
        <div className="landing-meta-usage">
          <span className="landing-meta-bar" aria-hidden="true">
            <m.span
              className="landing-meta-bar-fill"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: barWidth }}
              transition={{ duration: 0.9, delay: 0.5 + floatDelay / 3, ease: "easeOut" }}
            />
          </span>
          <span className="landing-meta-percent">
            {(pokemon.usage * 100).toFixed(1)}%
            <span className="visually-hidden"> of teams</span>
          </span>
        </div>
      )}

      {(pokemon.item || pokemon.teraType) && (
        <p className="landing-meta-details">
          {pokemon.item && <span className="landing-meta-item">{pokemon.item}</span>}
          {pokemon.teraType && (
            <span
              className={`pokemon-type-badge pokemon-type-${pokemon.teraType.toLowerCase()} landing-meta-tera`}
            >
              <span className="visually-hidden">Tera </span>
              {pokemon.teraType}
            </span>
          )}
        </p>
      )}
    </m.li>
  );
}
