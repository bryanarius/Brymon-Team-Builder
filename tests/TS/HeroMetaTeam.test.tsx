// @vitest-environment jsdom
import { render, screen, within } from "@testing-library/react";
import { beforeAll, expect, test, vi } from "vitest";
import { HeroMetaTeam, type HeroMeta } from "../../resources/ts/landing/HeroMetaTeam";

// The landing hero as a visitor sees it, once the entrance animation ends.

beforeAll(() => {
  // jsdom has no matchMedia; MotionConfig uses it to check "reduce motion".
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
});

const LIVE: HeroMeta = {
  live: true,
  formatName: "OU",
  battles: 568200,
  pokemon: [
    { name: "Great Tusk", usage: 0.305, item: "Heavy-Duty Boots", teraType: "Steel" },
    { name: "Gholdengo", usage: 0.287, item: "Air Balloon", teraType: "Fairy" },
    { name: "Roaring Moon", usage: 0.25, item: "Booster Energy", teraType: "Ground" },
    { name: "Zamazenta", usage: 0.24, item: "Leftovers", teraType: "Steel" },
    { name: "Kingambit", usage: 0.24, item: "Leftovers", teraType: "Ghost" },
    { name: "Ogerpon-Wellspring", usage: 0.197, item: "Wellspring Mask", teraType: "Water" },
  ],
};

test("shows this month's top six with usage, item, and Tera type", () => {
  render(<HeroMetaTeam meta={LIVE} />);

  expect(screen.getByText("Top 6 in OU this month")).toBeInTheDocument();
  expect(screen.getByText(/568\.2K battles/)).toBeInTheDocument();

  const cards = screen.getAllByRole("listitem");

  expect(cards).toHaveLength(6);

  const first = within(cards[0] as HTMLElement);

  expect(first.getByText("#1")).toBeInTheDocument();
  expect(first.getByText("Great Tusk")).toBeInTheDocument();
  expect(first.getByText(/30\.5%/)).toBeInTheDocument();
  expect(first.getByText("Heavy-Duty Boots")).toBeInTheDocument();
  expect(first.getByText("Steel")).toHaveClass("pokemon-type-steel");
});

test("sprites are decorative and come from Showdown", () => {
  const { container } = render(<HeroMetaTeam meta={LIVE} />);
  const sprites = container.querySelectorAll("img");

  expect(sprites).toHaveLength(6);
  expect(sprites[5]).toHaveAttribute(
    "src",
    "https://play.pokemonshowdown.com/sprites/home-centered/ogerpon-wellspring.png",
  );
  // The names are right below them, so screen readers skip the images.
  expect(sprites[5]).toHaveAttribute("alt", "");
});

test("without cached stats it shows the showcase team, with no ranks or numbers", () => {
  render(
    <HeroMetaTeam
      meta={{
        live: false,
        formatName: "OU",
        battles: 0,
        pokemon: ["Garchomp", "Dragapult", "Gholdengo", "Great Tusk", "Kingambit", "Corviknight"].map(
          (name) => ({ name, usage: null, item: null, teraType: null }),
        ),
      }}
    />,
  );

  expect(screen.getByText("Build a team like this one")).toBeInTheDocument();
  expect(screen.getAllByRole("listitem")).toHaveLength(6);
  expect(screen.queryByText("#1")).not.toBeInTheDocument();
  expect(screen.queryByText(/%/)).not.toBeInTheDocument();
});
