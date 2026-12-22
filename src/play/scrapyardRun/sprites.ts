import { createSculptor, type Sculptor } from '../../drawing/solids';
import { createTurnedSprites, type SpriteSize } from '../../drawing/turnedSprites';
import type { Sprite } from '../../types';
import { type BigStance, buildBigRobot } from './bigRobot';
import { PART_REST_HEIGHT } from '../maze/drops';
import { buildSparePart, type SparePart } from './spareParts';
import { buildTangledRobot, type TangledLook, type TangledStance } from './tangledRobot';

export const TANGLED_SIZE: SpriteSize = { width: 50, height: 68, feetX: 25, feetY: 57 };
export const BIG_SIZE: SpriteSize = { width: 92, height: 116, feetX: 46, feetY: 98 };

/** The feet of a part are below its middle, so that it can be drawn at any height. */
export const PART_SIZE: SpriteSize = { width: 20, height: 20, feetX: 10, feetY: 15 };

const spriteCache = new Map<string, Sprite>();

function getSprite(key: string, facing: number, size: SpriteSize, build: (sculptor: Sculptor) => void): Sprite {
  let sprite = spriteCache.get(key);

  if (!sprite) {
    const { model, sculptor } = createSculptor();
    build(sculptor);
    [sprite] = createTurnedSprites(model, 1, facing, size);
    spriteCache.set(key, sprite);
  }

  return sprite;
}

export function getTangledSprite(look: TangledLook, facing: number, stance: TangledStance): Sprite {
  return getSprite(JSON.stringify(['tangled', look, facing, stance]), facing, TANGLED_SIZE, (sculptor) =>
    buildTangledRobot(sculptor, look, stance),
  );
}

export function getBigRobotSprite(facing: number, stance: BigStance): Sprite {
  return getSprite(JSON.stringify(['big', facing, stance]), facing, BIG_SIZE, (sculptor) =>
    buildBigRobot(sculptor, stance),
  );
}

/** A part with its middle where the feet of the sprite are, PART_REST_HEIGHT above the floor. */
export function getSparePartSprite(part: SparePart, frame: number): Sprite {
  return getSprite(`part|${part}|${frame}`, 0, PART_SIZE, (sculptor) =>
    buildSparePart(sculptor, part, frame, { x: 0.5, y: 0.5, z: PART_REST_HEIGHT }),
  );
}
