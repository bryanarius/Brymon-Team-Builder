import { domAnimation, LazyMotion, m, MotionConfig } from "motion/react";
import { showdownHomeSpriteUrl } from "../showdown-sprites";

/*
|--------------------------------------------------------------------------
| Closing Call To Action: Drifting Sprites
|--------------------------------------------------------------------------
|
| The hero's six Pokémon again, drifting slowly behind the last section so
| the page ends where it began. Purely decorative (aria-hidden in PHP).
| Placed around the edges so the text in the middle stays readable; with
| "reduce motion" on they hold still.
|
*/

// Where each sprite sits (percent of the section) and how big it is.
export const CTA_SPRITE_SPOTS = [
  { left: 4, top: 14, size: 130 },
  { left: 13, top: 58, size: 96 },
  { left: 24, top: 8, size: 72 },
  { left: 74, top: 10, size: 84 },
  { left: 84, top: 54, size: 128 },
  { left: 58, top: 6, size: 64 },
] as const;

export function CtaSprites({ names }: { names: string[] }) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        {names.slice(0, CTA_SPRITE_SPOTS.length).map((name, index) => {
          const spot = CTA_SPRITE_SPOTS[index]!;
          // Each drifts on its own rhythm, so they never move in step.
          const duration = 9 + index * 1.7;

          return (
            <m.img
              key={name}
              className="landing-cta-sprite"
              src={showdownHomeSpriteUrl(name)}
              alt=""
              width={spot.size}
              height={spot.size}
              loading="lazy"
              draggable={false}
              style={{ left: `${spot.left}%`, top: `${spot.top}%` }}
              initial={{ opacity: 0, scale: 0.8 }}
              whileInView={{ opacity: 0.55, scale: 1 }}
              viewport={{ once: true }}
              animate={{
                x: [0, index % 2 === 0 ? 14 : -14, 0],
                y: [0, -18, 0],
                rotate: [0, index % 2 === 0 ? 4 : -4, 0],
              }}
              transition={{
                opacity: { duration: 0.8, delay: index * 0.1 },
                scale: { duration: 0.8, delay: index * 0.1 },
                x: { duration, repeat: Infinity, ease: "easeInOut" },
                y: { duration: duration * 0.8, repeat: Infinity, ease: "easeInOut" },
                rotate: { duration: duration * 1.2, repeat: Infinity, ease: "easeInOut" },
              }}
            />
          );
        })}
      </MotionConfig>
    </LazyMotion>
  );
}
