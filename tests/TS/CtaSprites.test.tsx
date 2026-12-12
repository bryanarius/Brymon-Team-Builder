// @vitest-environment jsdom
import { render } from "@testing-library/react";
import { beforeAll, expect, test, vi } from "vitest";
import { CTA_SPRITE_SPOTS, CtaSprites } from "../../resources/ts/landing/CtaSprites";

// jsdom has neither; Motion uses them for whileInView and reduce motion.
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

const SIX = ["Great Tusk", "Gholdengo", "Roaring Moon", "Zamazenta", "Kingambit", "Ogerpon-Wellspring"];

test("one decorative sprite per spot, placed around the edges", () => {
  const { container } = render(<CtaSprites names={SIX} />);
  const sprites = [...container.querySelectorAll("img")];

  expect(sprites).toHaveLength(CTA_SPRITE_SPOTS.length);
  sprites.forEach((sprite, index) => {
    expect(sprite).toHaveAttribute("alt", "");
    expect(sprite.style.left).toBe(`${CTA_SPRITE_SPOTS[index]!.left}%`);
  });
  expect(sprites[0]).toHaveAttribute(
    "src",
    "https://play.pokemonshowdown.com/sprites/home-centered/greattusk.png",
  );
});

test("never more sprites than spots", () => {
  const { container } = render(<CtaSprites names={[...SIX, "Garchomp", "Dragapult"]} />);

  expect(container.querySelectorAll("img")).toHaveLength(CTA_SPRITE_SPOTS.length);
});
