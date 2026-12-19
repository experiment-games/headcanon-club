import { createSpriteCanvas } from '../drawing/canvas';
import type { FurnitureSprite } from '../furniture/furnitureSprites';
import { EYES_HEIGHT, EYES_WIDTH, type Face, findFace } from '../magic/face';
import type { Context2D, Sprite, Vector } from '../types';

const INK = '#1b1730';
const WHITE = '#fffdf6';

/** Each eye is a white square with an outline, which it shares with the other one in the middle. */
const EYE_LEFTS = [1, 6];
const EYE_SIZE = 4;

/** Below this, a piece is still half asleep. */
const OPEN_WAKEFULNESS = 0.6;

const BLINK_CYCLE_SECONDS = 2.9;
const BLINK_SECONDS = 0.14;

/** Where the eyes of a piece are, and how deep in the room that part of it is. */
interface PlacedFace extends Omit<Face, 'spriteIndex'>, Pick<FurnitureSprite, 'tileDepth' | 'layer'> {}

const faceCache = new Map<string, PlacedFace>();
const spriteCache = new Map<string, Sprite>();

/**
 * Where the eyes go on the sprites of a piece. The key is the same for all frames of an animation, because the eyes would
 * tremble if they had a place of their own in each.
 */
export function getFace(key: string, sprites: FurnitureSprite[]): PlacedFace {
  let face = faceCache.get(key);

  if (!face) {
    const { spriteIndex, left, top } = findFace(sprites);
    const { tileDepth, layer } = sprites[spriteIndex];
    face = { left, top, tileDepth, layer };
    faceCache.set(key, face);
  }

  return face;
}

function drawOpenEye(context: Context2D, left: number, [lookX, lookY]: Vector): void {
  context.fillStyle = INK;
  context.fillRect(left, 0, EYE_SIZE, EYES_HEIGHT);
  context.fillRect(left - 1, 1, EYE_SIZE + 2, EYE_SIZE);
  context.fillStyle = WHITE;
  context.fillRect(left, 1, EYE_SIZE, EYE_SIZE);
  context.fillStyle = INK;
  context.fillRect(left + 1 + lookX, 2 + lookY, 2, 2);
}

function drawClosedEye(context: Context2D, left: number): void {
  context.fillStyle = INK;
  context.fillRect(left, 3, EYE_SIZE, 1);
}

/** Draws both eyes looking somewhere, or closed for null. */
function createEyesSprite(look: Vector | null): Sprite {
  const { canvas, context } = createSpriteCanvas(EYES_WIDTH, EYES_HEIGHT);

  for (const left of EYE_LEFTS) {
    if (look) {
      drawOpenEye(context, left, look);
    } else {
      drawClosedEye(context, left);
    }
  }

  const { data } = context.getImageData(0, 0, EYES_WIDTH, EYES_HEIGHT);
  const mask = new Uint8Array(EYES_WIDTH * EYES_HEIGHT).map((_value, i) => (data[i * 4 + 3] ? 1 : 0));

  return { canvas, mask, width: EYES_WIDTH, height: EYES_HEIGHT };
}

/** The eyes of a piece that is awake. They look to a side (-1, 0 or 1 for x and y), and blink every now and then. */
export function getEyesSprite(look: Vector, wakefulness: number, now: number): Sprite {
  const isOpen = wakefulness > OPEN_WAKEFULNESS && now % BLINK_CYCLE_SECONDS > BLINK_SECONDS;
  const key = isOpen ? look.join('|') : 'closed';
  let sprite = spriteCache.get(key);

  if (!sprite) {
    sprite = createEyesSprite(isOpen ? look : null);
    spriteCache.set(key, sprite);
  }

  return sprite;
}
