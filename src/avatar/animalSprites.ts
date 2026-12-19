import { createSculptor, type Sculptor } from '../drawing/solids';
import { createTurnedSprites, type SpriteSize } from '../drawing/turnedSprites';
import type { AnimalLook, Look, Sprite } from '../types';
import { type AnimalStance, buildAnimal } from './animals';
import { buildFrog } from './frog';

export const ANIMAL_SIZE: SpriteSize = { width: 44, height: 52, feetX: 22, feetY: 40 };

const spriteCache = new Map<string, Sprite>();

function getSprite(key: string, facing: number, build: (sculptor: Sculptor) => void): Sprite {
  let sprite = spriteCache.get(key);

  if (!sprite) {
    const { model, sculptor } = createSculptor();
    build(sculptor);
    [sprite] = createTurnedSprites(model, 1, facing, ANIMAL_SIZE);
    spriteCache.set(key, sprite);
  }

  return sprite;
}

export function getAnimalSprite(look: AnimalLook, facing: number, stance: AnimalStance): Sprite {
  return getSprite(JSON.stringify([look, facing, stance]), facing, (sculptor) => buildAnimal(sculptor, look, stance));
}

/** The frog that someone was turned into. */
export function getFrogSprite(look: Look, facing: number, stance: AnimalStance): Sprite {
  const { top, hat } = look.clothes;

  return getSprite(JSON.stringify(['frog', top.colour, hat, facing, stance]), facing, (sculptor) =>
    buildFrog(sculptor, look, stance),
  );
}
