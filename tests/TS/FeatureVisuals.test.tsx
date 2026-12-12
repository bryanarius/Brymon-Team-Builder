// @vitest-environment jsdom
import { render, screen, within } from "@testing-library/react";
import { beforeAll, expect, test, vi } from "vitest";
import {
  AnalysisVisual,
  CalcVisual,
  MetaVisual,
  multiplierLabel,
  SAMPLE_RESULTS,
  SocialVisual,
} from "../../resources/ts/landing/FeatureVisuals";

/*
 * The landing page's feature row visuals, as rendered. whileInView needs
 * IntersectionObserver and MotionConfig needs matchMedia; jsdom has
 * neither, so both are stubbed (nothing "scrolls into view" here, which
 * is fine: the content is all in the page from the start).
 */

beforeAll(() => {
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      matches: false,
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
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});

test("multipliers read like the defensive chart", () => {
  expect(multiplierLabel(4)).toBe("4×");
  expect(multiplierLabel(2)).toBe("2×");
  expect(multiplierLabel(1)).toBe("");
  expect(multiplierLabel(0.5)).toBe("½");
  expect(multiplierLabel(0.25)).toBe("¼");
  expect(multiplierLabel(0)).toBe("0");
});

test("the chart is worked out by the real type chart, abilities included", () => {
  const { container } = render(<AnalysisVisual />);
  const rows = [...container.querySelectorAll("tbody tr")];
  const cells = (type: string) =>
    [...(rows.find((row) => row.textContent?.startsWith(type))?.querySelectorAll("td") ?? [])].map(
      (cell) => cell.textContent,
    );

  // Team order: Great Tusk, Gholdengo, Kingambit, Dragapult, Ogerpon-Wellspring, Corviknight.
  expect(cells("Fighting")).toEqual(["", "0", "4×", "0", "", ""]);
  // Water Absorb makes Ogerpon-Wellspring immune to Water.
  expect(cells("Water")).toEqual(["2×", "", "", "½", "0", ""]);
  expect(cells("Ground")[5]).toBe("0");
});

test("the calculator shows its sample matchup's real ranges", () => {
  render(<CalcVisual />);

  for (const result of SAMPLE_RESULTS) {
    expect(screen.getByText(`${result.min}% – ${result.max}%`)).toBeInTheDocument();
  }
  expect(screen.getAllByText("Guaranteed OHKO")).toHaveLength(2);
});

test("meta stats show this month's #1 and its moves", () => {
  render(
    <MetaVisual
      pokemon={{
        name: "Great Tusk",
        usage: 0.305,
        item: "Heavy-Duty Boots",
        teraType: "Steel",
        moves: [
          { name: "Headlong Rush", share: 0.95 },
          { name: "Rapid Spin", share: 0.91 },
        ],
      }}
    />,
  );

  expect(screen.getByText("Great Tusk")).toBeInTheDocument();
  expect(screen.getByText("on 30.5% of teams")).toBeInTheDocument();
  expect(screen.getByText("Headlong Rush")).toBeInTheDocument();
  expect(screen.getByText("95%")).toBeInTheDocument();
  // Screen readers get it as one sentence.
  expect(screen.getByText(/Great Tusk is on 30\.5% of teams this month/)).toHaveClass(
    "visually-hidden",
  );
});

test("without cached stats, meta points to the Meta page instead of making numbers up", () => {
  render(<MetaVisual pokemon={null} />);

  expect(screen.getByRole("link", { name: "Meta page" })).toHaveAttribute("href", "/meta");
  expect(screen.queryByText(/%/)).not.toBeInTheDocument();
});

test("the social card is decorative, with a summary for screen readers", () => {
  const { container } = render(<SocialVisual />);
  const figure = within(container.querySelector("figure") as HTMLElement);

  expect(figure.getByText(/A shared team card being liked and bookmarked/)).toBeInTheDocument();
  expect(container.querySelector(".feature-social")).toHaveAttribute("aria-hidden", "true");
});
