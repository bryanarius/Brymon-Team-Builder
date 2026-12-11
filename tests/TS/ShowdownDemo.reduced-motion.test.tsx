// @vitest-environment jsdom
import { act, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

/*
 * Its own file: Motion reads "reduce motion" once and remembers it, so
 * this needs a fresh copy of Motion (Vitest gives each file one).
 */

let showDemo: () => void = () => {};

vi.stubGlobal(
  "matchMedia",
  vi.fn((query: string) => ({
    matches: query.includes("reduce"),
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

test("with reduce motion on, it skips straight to the finished team", async () => {
  const { ShowdownDemo } = await import("../../resources/ts/landing/ShowdownDemo");
  const { container } = render(<ShowdownDemo />);
  const demo = container.querySelector(".showdown-demo") as HTMLElement;

  act(() => showDemo());

  // No streaming paste: the whole export and the readout at once.
  expect(demo).toHaveAttribute("data-phase", "done");
  expect(demo.querySelector("code")?.textContent).toContain("- Roost");
  expect(screen.getByText(/3 Pokémon are weak to/)).toBeInTheDocument();
});
