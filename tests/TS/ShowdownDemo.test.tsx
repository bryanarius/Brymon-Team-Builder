// @vitest-environment jsdom
import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { analyzeDemoTeam, DEMO_TEAM } from "../../resources/ts/landing/showdown-demo";

/*
 * The "Paste from Showdown" demo. Motion's useInView and reduced-motion
 * check use IntersectionObserver and matchMedia, which jsdom lacks, so
 * both are stubbed: tests decide when the demo "scrolls into view".
 *
 * Motion remembers the reduce-motion setting for as long as it's loaded,
 * and vi.resetModules() doesn't reload packages, so the reduce-motion test
 * has its own file: ShowdownDemo.reduced-motion.test.tsx.
 */

let showDemo: () => void = () => {};

function stubBrowser({ reduceMotion }: { reduceMotion: boolean }) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      matches: reduceMotion && query.includes("reduce"),
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
    })),
  );

  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(private callback: IntersectionObserverCallback) {}
      observe(target: Element) {
        showDemo = () =>
          this.callback(
            [{ isIntersecting: true, target } as unknown as IntersectionObserverEntry],
            this as unknown as IntersectionObserver,
          );
      }
      unobserve() {}
      disconnect() {}
    },
  );
}

async function renderDemo() {
  // A fresh copy per test, so Motion reads this test's matchMedia.
  const { ShowdownDemo } = await import("../../resources/ts/landing/ShowdownDemo");
  const view = render(<ShowdownDemo />);

  return view.container.querySelector(".showdown-demo") as HTMLElement;
}

beforeEach(() => {
  vi.resetModules();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("the readout comes from the real team analysis", () => {
  const readout = analyzeDemoTeam(DEMO_TEAM);

  // Gholdengo, Kingambit, and Corviknight are all part Steel.
  expect(readout.topWeakness?.type).toBe("fire");
  expect(readout.topWeakness?.pokemon).toHaveLength(3);
  // Ogerpon-Wellspring's Water Absorb counts, not just types.
  expect(readout.immunities).toContain("water");
  expect(readout.immunities).toContain("ground");
});

test("nothing plays until the demo scrolls into view", async () => {
  stubBrowser({ reduceMotion: false });

  const demo = await renderDemo();

  expect(demo).toHaveAttribute("data-phase", "waiting");
  expect(screen.queryByText(/weak to/)).not.toBeInTheDocument();
});

test("in view, it pastes, imports, then shows the readout", async () => {
  stubBrowser({ reduceMotion: false });
  vi.useFakeTimers();

  const demo = await renderDemo();

  act(() => showDemo());
  expect(demo).toHaveAttribute("data-phase", "pasting");

  // Every line of the paste, then the Import press. Each line's timer is
  // set after React re-renders, so step time forward a little at a time.
  for (let step = 0; step < 200 && demo.dataset.phase !== "done"; step++) {
    act(() => {
      vi.advanceTimersByTime(50);
    });
  }

  expect(demo).toHaveAttribute("data-phase", "done");
  expect(demo.querySelector("code")?.textContent).toContain("- Roost");
  expect(screen.getByText(/3 Pokémon are weak to/)).toBeInTheDocument();
  expect(screen.getByText("Fire")).toHaveClass("pokemon-type-fire");
});

test("screen readers get a summary instead of the animation", async () => {
  stubBrowser({ reduceMotion: false });

  const demo = await renderDemo();

  expect(demo.querySelector("figcaption")).toHaveTextContent(
    "Example: a Showdown export of Great Tusk, Gholdengo, Kingambit, Dragapult, Ogerpon-Wellspring, Corviknight, imported into Brymon.",
  );
  expect(demo.querySelector(".showdown-demo-window")).toHaveAttribute("aria-hidden", "true");
});
