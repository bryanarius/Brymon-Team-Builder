import { useState } from "react";
import { showdownHomeSpriteUrl } from "../showdown-sprites";

type PokemonSpriteProps = {
  /** Showdown's name, e.g. "Great Tusk" or "Ogerpon-Wellspring". */
  name: string;
  size: number;
  className?: string;
};

/**
 * A Pokémon HOME render, decorative (the name is always shown nearby). If
 * the image can't load it disappears rather than showing a broken icon;
 * keyed by name, so picking another Pokémon tries again.
 */
export function PokemonSprite({ name, size, className }: PokemonSpriteProps) {
  return <Sprite key={name} name={name} size={size} className={className} />;
}

function Sprite({ name, size, className }: PokemonSpriteProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return null;
  }

  return (
    <img
      className={className}
      src={showdownHomeSpriteUrl(name)}
      alt=""
      width={size}
      height={size}
      draggable={false}
      onError={() => setFailed(true)}
    />
  );
}
