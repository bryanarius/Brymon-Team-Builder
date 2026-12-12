import { StrictMode, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { CtaSprites } from "./CtaSprites";
import { AnalysisVisual, CalcVisual, MetaVisual, SocialVisual } from "./FeatureVisuals";
import { HeroMetaTeam, type HeroMeta } from "./HeroMetaTeam";
import { ShowdownDemo } from "./ShowdownDemo";

/*
|--------------------------------------------------------------------------
| Landing Page Island
|--------------------------------------------------------------------------
|
| PHP renders the home page, its headings and buttons (so they show at
| once, with or without JavaScript), and this month's meta team as JSON.
| React renders the animated pieces beside them: the hero's meta team, the
| "Paste from Showdown" demo, the feature row visuals, and the sprites
| behind the closing call to action.
|
*/

const meta = readMeta();

function mount(element: Element | null, content: ReactNode) {
  if (element) {
    createRoot(element).render(<StrictMode>{content}</StrictMode>);
  }
}

if (meta) {
  mount(document.getElementById("landing-hero-root"), <HeroMetaTeam meta={meta} />);
}

mount(document.getElementById("landing-showdown-root"), <ShowdownDemo />);

const FEATURE_VISUALS: Record<string, () => ReactNode> = {
  analysis: () => <AnalysisVisual />,
  calc: () => <CalcVisual />,
  meta: () => <MetaVisual pokemon={meta?.live ? (meta.pokemon[0] ?? null) : null} />,
  social: () => <SocialVisual />,
};

document.querySelectorAll<HTMLElement>("[data-landing-visual]").forEach((element) => {
  const render = FEATURE_VISUALS[element.dataset.landingVisual ?? ""];

  if (render) {
    mount(element, render());
  }
});

// The closing call to action's drifting sprites: the hero's six again.
if (meta) {
  mount(
    document.getElementById("landing-cta-sprites"),
    <CtaSprites names={meta.pokemon.map((pokemon) => pokemon.name)} />,
  );
}

revealOnScroll();

function readMeta(): HeroMeta | null {
  const element = document.getElementById("landing-hero-data");

  try {
    return JSON.parse(element?.textContent ?? "null") as HeroMeta | null;
  } catch (error) {
    console.error("Couldn't read the hero data:", error);
    return null;
  }
}

/**
 * Fades PHP-rendered [data-reveal] blocks in as they scroll into view. The
 * hiding CSS only applies once this runs (html.landing-reveal), so without
 * JavaScript everything is simply visible.
 */
function revealOnScroll() {
  const blocks = document.querySelectorAll("[data-reveal]");

  if (blocks.length === 0 || !("IntersectionObserver" in window)) {
    return;
  }

  document.documentElement.classList.add("landing-reveal");

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-revealed");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.25 },
  );

  blocks.forEach((block) => observer.observe(block));
}
