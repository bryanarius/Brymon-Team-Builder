import {
  AnimatePresence,
  domAnimation,
  LazyMotion,
  m,
  MotionConfig,
  useInView,
  useReducedMotion,
  type Variants,
} from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { formatTypeName } from "../analysis/team-analysis";
import { analyzeDemoTeam, DEMO_PASTE, DEMO_TEAM, type DemoPokemon } from "./showdown-demo";
import { showdownHomeSpriteUrl } from "../showdown-sprites";

/*
|--------------------------------------------------------------------------
| "Paste From Showdown" Demo
|--------------------------------------------------------------------------
|
| Plays once, when it scrolls into view: a Showdown export streams into
| the box, Import is pressed, six sprites pop into the team, and the
| analysis readout appears. With "reduce motion" on it skips straight to
| the finished team.
|
*/

export type DemoPhase = "waiting" | "pasting" | "importing" | "done";

const LINE_DELAY_MS = 28;
const IMPORT_PRESS_MS = 550;

const PASTE_LINES = DEMO_PASTE.split("\n");

const slots: Variants = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.08 } },
};

const slot: Variants = {
  hidden: { opacity: 0, scale: 0.4, y: 12 },
  shown: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { type: "spring", stiffness: 380, damping: 20 },
  },
};

type ShowdownDemoProps = {
  team?: DemoPokemon[];
  paste?: string[];
};

export function ShowdownDemo({ team = DEMO_TEAM, paste = PASTE_LINES }: ShowdownDemoProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const codeRef = useRef<HTMLPreElement>(null);
  const inView = useInView(containerRef, { once: true, amount: 0.35 });
  const reduceMotion = useReducedMotion();
  const [phase, setPhase] = useState<DemoPhase>("waiting");
  const [linesShown, setLinesShown] = useState(0);
  const readout = useMemo(() => analyzeDemoTeam(team), [team]);

  // Start when scrolled into view, or show the result at once.
  useEffect(() => {
    if (!inView || phase !== "waiting") {
      return;
    }

    if (reduceMotion) {
      setLinesShown(paste.length);
      setPhase("done");
    } else {
      setPhase("pasting");
    }
  }, [inView, phase, reduceMotion, paste.length]);

  // Stream the paste in, a line at a time.
  useEffect(() => {
    if (phase !== "pasting") {
      return;
    }

    if (linesShown >= paste.length) {
      setPhase("importing");
      return;
    }

    const timer = window.setTimeout(() => setLinesShown((shown) => shown + 1), LINE_DELAY_MS);

    return () => window.clearTimeout(timer);
  }, [phase, linesShown, paste.length]);

  // Press Import, then show the team.
  useEffect(() => {
    if (phase !== "importing") {
      return;
    }

    const timer = window.setTimeout(() => setPhase("done"), IMPORT_PRESS_MS);

    return () => window.clearTimeout(timer);
  }, [phase]);

  // Keep the newest lines in view, like a real paste.
  useEffect(() => {
    const code = codeRef.current;

    if (code) {
      code.scrollTop = code.scrollHeight;
    }
  }, [linesShown]);

  const names = team.map((pokemon) => pokemon.name).join(", ");

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <figure className="showdown-demo" ref={containerRef} data-phase={phase}>
          <figcaption className="visually-hidden">
            Example: a Showdown export of {names}, imported into Brymon.
          </figcaption>

          <div className="showdown-demo-window" aria-hidden="true">
            <div className="showdown-demo-titlebar">
              <span className="showdown-demo-dots">
                <span />
                <span />
                <span />
              </span>
              Import from Showdown
            </div>

            <pre className="showdown-demo-code" ref={codeRef}>
              <code>
                {paste.slice(0, linesShown).join("\n")}
                {phase === "pasting" && <span className="showdown-demo-caret" />}
              </code>
            </pre>

            <m.span
              className="showdown-demo-import"
              animate={
                phase === "importing"
                  ? { scale: [1, 0.92, 1.04, 1], boxShadow: "0 0 0 6px rgba(244, 197, 66, 0.25)" }
                  : { scale: 1, boxShadow: "0 0 0 0 rgba(244, 197, 66, 0)" }
              }
              transition={{ duration: 0.45 }}
            >
              Import Team
            </m.span>
          </div>

          <div className="showdown-demo-result">
            <m.ol
              className="showdown-demo-team"
              variants={slots}
              initial="hidden"
              animate={phase === "done" ? "shown" : "hidden"}
              aria-hidden="true"
            >
              {/* Empty slots from the start; the sprites pop into them. */}
              {team.map((pokemon) => (
                <li
                  key={pokemon.name}
                  className={`showdown-demo-slot${phase === "done" ? " is-filled" : ""}`}
                >
                  <m.img
                    src={showdownHomeSpriteUrl(pokemon.name)}
                    alt=""
                    width={64}
                    height={64}
                    loading="lazy"
                    draggable={false}
                    variants={slot}
                  />
                </li>
              ))}
            </m.ol>

            <AnimatePresence>
              {phase === "done" && (
                <m.div
                  className="showdown-demo-readout"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.55, duration: 0.4 }}
                >
                  {readout.topWeakness && (
                    <p className="showdown-demo-finding is-warning">
                      <span className="showdown-demo-finding-icon" aria-hidden="true">!</span>
                      <span>
                        {readout.topWeakness.pokemon.length} Pokémon are weak to{" "}
                        <span
                          className={`pokemon-type-badge pokemon-type-${readout.topWeakness.type}`}
                        >
                          {formatTypeName(readout.topWeakness.type)}
                        </span>
                      </span>
                    </p>
                  )}

                  {readout.immunities.length > 0 && (
                    <p className="showdown-demo-finding is-positive">
                      <span className="showdown-demo-finding-icon" aria-hidden="true">✓</span>
                      <span>
                        Immune to{" "}
                        {readout.immunities.map((type) => (
                          <span key={type} className={`pokemon-type-badge pokemon-type-${type}`}>
                            {formatTypeName(type)}
                          </span>
                        ))}
                      </span>
                    </p>
                  )}
                </m.div>
              )}
            </AnimatePresence>
          </div>
        </figure>
      </MotionConfig>
    </LazyMotion>
  );
}
