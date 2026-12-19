import { createSculptor } from '../drawing/solids';
import { createTurnedSprites, type SpriteSize } from '../drawing/turnedSprites';
import type { AnimalLook, Sprite } from '../types';
import { type AnimalStance, buildAnimal } from './animals';

export const ANIMAL_SIZE: SpriteSize = { width: 44, height: 52, feetX: 22, feetY: 40 };

const spriteCache = new Map<string, Sprite>();

export function getAnimalSprite(look: AnimalLook, facing: number, stance: AnimalStance): Sprite {
  const key = JSON.stringify([look, facing, stance]);
  let sprite = spriteCache.get(key);

  if (!sprite) {
    const { model, sculptor } = createSculptor();
    buildAnimal(sculptor, look, stance);
    [sprite] = createTurnedSprites(model, 1, facing, ANIMAL_SIZE);
    spriteCache.set(key, sprite);
  }

  return sprite;
}
