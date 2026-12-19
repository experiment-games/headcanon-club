import { TILE_HALF_HEIGHT } from '../config';
import type { Sprite, Vector } from '../types';
import { createModelSprites } from './modelSprites';
import type { Model } from './solids';

export interface SpriteSize {
  width: number;
  height: number;
  /** Where the middle of the tile is inside the sprite, at floor height. */
  feetX: number;
  feetY: number;
}

/** Turns a point around the middle of the tile. */
function turnPoint([x, y]: Vector, angle: number): Vector {
  const cosine = Math.cos(angle);
  const sine = Math.sin(angle);

  return [0.5 + (x - 0.5) * cosine - (y - 0.5) * sine, 0.5 + (x - 0.5) * sine + (y - 0.5) * cosine];
}

/** Draws a model that looks towards +x, turned to a facing (0-7). Every layer of the model becomes its own sprite. */
export function createTurnedSprites(model: Model, layerCount: number, facing: number, size: SpriteSize): Sprite[] {
  const angle = (facing * Math.PI) / 4;

  return createModelSprites(model, {
    width: size.width,
    height: size.height,
    origin: [size.feetX, size.feetY - TILE_HALF_HEIGHT],
    toScene: (point) => turnPoint(point, angle),
    toModel: (point) => turnPoint(point, -angle),
    spriteCount: layerCount,
    getSpriteIndex: (layer) => layer,
  });
}
