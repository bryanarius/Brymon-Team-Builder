import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { HeroMetaTeam, type HeroMeta } from "./HeroMetaTeam";
import { ShowdownDemo } from "./ShowdownDemo";

/*
|--------------------------------------------------------------------------
| Landing Page Island
|--------------------------------------------------------------------------
|
| PHP renders the home page, its headings and buttons (so they show at
| once, with or without JavaScript), and this month's meta team as JSON.
| React renders the animated pieces beside them: the hero's meta team and
| the "Paste from Showdown" demo.
|
*/

const root = document.getElementById("landing-hero-root");
const meta = readMeta();

if (root && meta) {
  createRoot(root).render(
    <StrictMode>
      <HeroMetaTeam meta={meta} />
    </StrictMode>,
  );
}

// The "Paste from Showdown" demo further down the page.
const demoRoot = document.getElementById("landing-showdown-root");

if (demoRoot) {
  createRoot(demoRoot).render(
    <StrictMode>
      <ShowdownDemo />
    </StrictMode>,
  );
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
