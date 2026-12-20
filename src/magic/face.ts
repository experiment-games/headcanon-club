import type { Area } from '../drawing/paint';
import { type FurnitureSprite, getSpritesArea } from '../furniture/furnitureSprites';
import type { Vector } from '../types';

// Finds a place for the eyes of a piece that is awake. Furniture has no front that works for every item, so the eyes are
// on its picture instead of on its model, and always look at the camera.

/** The size of both eyes together, in pixels. */
export const EYES_WIDTH = 11;
export const EYES_HEIGHT = 6;

/** How far from the top of a piece its eyes are, compared to its height. */
const EYE_LEVEL = 0.3;

/** How many pixels further from the ideal place eyes may be, to be on the piece completely instead of next to it. */
const COVERAGE_WEIGHT = 60;

export interface Face {
  /** The index of the sprite that has the eyes on it. */
  spriteIndex: number;
  /** The top left corner of the eyes, in pixels from the back corner of the piece. */
  left: number;
  top: number;
}

type MaskedSprite = Pick<FurnitureSprite, 'mask' | 'width' | 'height' | 'originX' | 'originY'>;

/** Everything where eyes can go, with space around it for those that stick out. */
function getEyesArea(sprites: MaskedSprite[]): Area {
  const { left, top, width, height } = getSpritesArea(sprites);

  return {
    left: left - EYES_WIDTH,
    top: top - EYES_HEIGHT,
    width: width + EYES_WIDTH * 2,
    height: height + EYES_HEIGHT * 2,
  };
}

/** For every pixel of the area the index of the sprite that is visible there, or -1. The last sprite is in front. */
function findVisibleSprites(sprites: MaskedSprite[], area: Area): Int16Array {
  const visible = new Int16Array(area.width * area.height).fill(-1);

  sprites.forEach(({ mask, width, originX, originY }, spriteIndex) =>
    mask.forEach((value, i) => {
      if (value === 1) {
        const x = (i % width) - originX - area.left;
        const y = Math.floor(i / width) - originY - area.top;
        visible[y * area.width + x] = spriteIndex;
      }
    }),
  );

  return visible;
}

/** The place where the middle of the eyes should be, if the piece covers it. */
function getIdealPoint(visible: Int16Array, width: number): Vector {
  let left = Infinity;
  let right = -Infinity;
  let top = Infinity;
  let bottom = -Infinity;

  visible.forEach((spriteIndex, i) => {
    if (spriteIndex >= 0) {
      left = Math.min(left, i % width);
      right = Math.max(right, i % width);
      top = Math.min(top, Math.floor(i / width));
      bottom = Math.max(bottom, Math.floor(i / width));
    }
  });

  return [(left + right) / 2, top + (bottom - top) * EYE_LEVEL];
}

/** Finds where the eyes fit best on the sprites of a piece, which are in order from back to front. */
export function findFace(sprites: MaskedSprite[]): Face {
  const area = getEyesArea(sprites);
  const { width, height } = area;
  const visible = findVisibleSprites(sprites, area);
  const [idealX, idealY] = getIdealPoint(visible, width);
  let best: Face = { spriteIndex: 0, left: 0, top: 0 };
  let bestScore = -Infinity;

  for (let top = 0; top <= height - EYES_HEIGHT; top++) {
    for (let left = 0; left <= width - EYES_WIDTH; left++) {
      let covered = 0;
      let spriteIndex = -1;

      for (let i = 0; i < EYES_WIDTH * EYES_HEIGHT; i++) {
        const index = (top + Math.floor(i / EYES_WIDTH)) * width + left + (i % EYES_WIDTH);
        covered += visible[index] >= 0 ? 1 : 0;
        spriteIndex = Math.max(spriteIndex, visible[index]);
      }

      const distance = Math.hypot(left + EYES_WIDTH / 2 - idealX, top + EYES_HEIGHT / 2 - idealY);
      const score = (covered / (EYES_WIDTH * EYES_HEIGHT)) * COVERAGE_WEIGHT - distance;

      if (spriteIndex >= 0 && score > bestScore) {
        best = { spriteIndex, left: area.left + left, top: area.top + top };
        bestScore = score;
      }
    }
  }

  return best;
}
