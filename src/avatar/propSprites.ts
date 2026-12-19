import { createSculptor } from '../drawing/solids';
import { createTurnedSprites, type SpriteSize } from '../drawing/turnedSprites';
import type { Sprite } from '../types';
import { PROPS, type PropName } from './props';

/** The sprite of something that nobody holds. Its feet are where the bottom of the prop is. */
export const PROP_SIZE: SpriteSize = { width: 28, height: 28, feetX: 14, feetY: 20 };

const spriteCache = new Map<PropName, Sprite>();

export function getPropSprite(prop: PropName): Sprite {
  let sprite = spriteCache.get(prop);

  if (!sprite) {
    const { model, sculptor } = createSculptor();
    sculptor.startShape();
    PROPS[prop](sculptor, { x: 0.5, y: 0.5, z: 0 });
    [sprite] = createTurnedSprites(model, 1, 0, PROP_SIZE);
    spriteCache.set(prop, sprite);
  }

  return sprite;
}
