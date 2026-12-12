// @vitest-environment jsdom
import { fireEvent, render } from "@testing-library/react";
import { expect, test } from "vitest";
import { PokemonSprite } from "../../resources/ts/components/PokemonSprite";

test("a Pokémon HOME render, decorative", () => {
  const { container } = render(<PokemonSprite name="Great Tusk" size={64} />);
  const img = container.querySelector("img");

  expect(img).toHaveAttribute("src", "https://play.pokemonshowdown.com/sprites/home-centered/greattusk.png");
  expect(img).toHaveAttribute("alt", "");
  expect(img).toHaveAttribute("width", "64");
});

test("an image that fails disappears, and picking another Pokémon tries again", () => {
  const { container, rerender } = render(<PokemonSprite name="Missingno" size={64} />);

  fireEvent.error(container.querySelector("img") as HTMLImageElement);
  expect(container.querySelector("img")).toBeNull();

  rerender(<PokemonSprite name="Kingambit" size={64} />);
  expect(container.querySelector("img")).toHaveAttribute(
    "src",
    "https://play.pokemonshowdown.com/sprites/home-centered/kingambit.png",
  );
});
