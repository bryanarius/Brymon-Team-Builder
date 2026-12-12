import { StrictMode, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { CtaSprites } from "./CtaSprites";
import { AnalysisVisual, CalcVisual, MetaVisual, SocialVisual } from "./FeatureVisuals";
import { HeroMetaTeam, type HeroMeta } from "./HeroMetaTeam";
import { fetchLiveMeta } from "./live-meta";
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
| behind the closing call to action. If the server had no cached stats,
| the live ones are fetched here (live-meta.ts).
|
*/

const initialMeta = readMeta();

function mount(element: Element | null, content: ReactNode): Root | null {
  if (!element) {
    return null;
  }

  const root = createRoot(element);
  root.render(<StrictMode>{content}</StrictMode>);

  return root;
}

mount(document.getElementById("landing-showdown-root"), <ShowdownDemo />);

const FEATURE_VISUALS: Record<string, () => ReactNode> = {
  analysis: () => <AnalysisVisual />,
  calc: () => <CalcVisual />,
  social: () => <SocialVisual />,
};

document.querySelectorAll<HTMLElement>("[data-landing-visual]").forEach((element) => {
  const render = FEATURE_VISUALS[element.dataset.landingVisual ?? ""];

  if (render) {
    mount(element, render());
  }
});

/*
 * The pieces that show this month's meta: the hero, the Meta feature row,
 * and the sprites behind the closing call to action. Kept as roots so they
 * can be redrawn once live stats arrive.
 */
const metaRoots = {
  hero: document.getElementById("landing-hero-root"),
  metaRow: document.querySelector('[data-landing-visual="meta"]'),
  cta: document.getElementById("landing-cta-sprites"),
};

const heroRoot = metaRoots.hero ? createRoot(metaRoots.hero) : null;
const metaRowRoot = metaRoots.metaRow ? createRoot(metaRoots.metaRow) : null;
const ctaRoot = metaRoots.cta ? createRoot(metaRoots.cta) : null;

function renderMeta(meta: HeroMeta) {
  heroRoot?.render(
    <StrictMode>
      <HeroMetaTeam meta={meta} />
    </StrictMode>,
  );
  metaRowRoot?.render(
    <StrictMode>
      <MetaVisual pokemon={meta.live ? (meta.pokemon[0] ?? null) : null} />
    </StrictMode>,
  );
  ctaRoot?.render(
    <StrictMode>
      <CtaSprites names={meta.pokemon.map((pokemon) => pokemon.name)} />
    </StrictMode>,
  );
}

if (initialMeta) {
  renderMeta(initialMeta);

  // No cached stats on the server: fetch them here and swap the live team in.
  if (!initialMeta.live) {
    void fetchLiveMeta().then((liveMeta) => {
      if (liveMeta) {
        renderMeta(liveMeta);
      }
    });
  }
}

function readMeta(): HeroMeta | null {
  const element = document.getElementById("landing-hero-data");

  try {
    return JSON.parse(element?.textContent ?? "null") as HeroMeta | null;
  } catch (error) {
    console.error("Couldn't read the hero data:", error);
    return null;
  }
}
