import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { HeroMetaTeam, type HeroMeta } from "./HeroMetaTeam";

/*
|--------------------------------------------------------------------------
| Landing Page Island
|--------------------------------------------------------------------------
|
| PHP renders the home page, its headline and buttons (so they show at
| once, with or without JavaScript), and this month's meta team as JSON.
| React renders the animated hero visual beside them.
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

function readMeta(): HeroMeta | null {
  const element = document.getElementById("landing-hero-data");

  try {
    return JSON.parse(element?.textContent ?? "null") as HeroMeta | null;
  } catch (error) {
    console.error("Couldn't read the hero data:", error);
    return null;
  }
}
