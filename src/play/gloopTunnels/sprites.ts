import { createSpriteCanvas } from '../../drawing/canvas';
import { createSculptor, type Sculptor } from '../../drawing/solids';
import { createTurnedSprites, type SpriteSize } from '../../drawing/turnedSprites';
import type { Sprite, Vector } from '../../types';
import { PART_REST_HEIGHT } from '../maze/drops';
import { type BlobLook, type BlobParts, type BlobStance, createBlobParts } from './blobs';
import { buildLostThing, type LostThing } from './lostThings';
import { buildSnack, type Snack } from './snacks';

export const BLOB_SIZE: SpriteSize = { width: 48, height: 56, feetX: 24, feetY: 44 };
export const BIG_BLOB_SIZE: SpriteSize = { width: 104, height: 116, feetX: 52, feetY: 96 };

/** The feet of a thing are below its middle, so that it can be drawn at any height. */
export const THING_SIZE: SpriteSize = { width: 20, height: 20, feetX: 10, feetY: 15 };

type Colour = [red: number, green: number, blue: number];

const INK: Colour = [27, 22, 50];
const WHITE: Colour = [255, 255, 255];

/** How much of what is behind the jelly it hides: at its rim, where the eye looks along it, and in its middle. */
const RIM_OPACITY = 0.95;
const CORE_OPACITY = 0.8;

/** How much the thin jelly at the foot of a blob hides in its middle. */
const PUDDLE_OPACITY = 0.6;

/** How many pixels from its rim the jelly is as clear as it gets, for a little blob. */
const CLEAR_DEPTH = 4;

/** How much of its own colour a thing in the jelly keeps, and how much of the jelly in front of it is left. */
const THING_SHARE = 0.7;
const THING_COVER = 0.5;

/** How much ink is in the line around the jelly. The rest is the colour of the jelly, so that it looks soft. */
const OUTLINE_INK = 0.5;

/** How dark the shadow under a blob is, and how much the light that falls through it colours the floor. */
const SHADOW_OPACITY = 0.3;
const TINT_OPACITY = 0.3;

/** How far a circle on the floor with a radius of one tile reaches on the screen from its middle, in pixels. */
const FLOOR_REACH = { x: 22.6, y: 11.3 };

const spriteCache = new Map<string, Sprite>();

function buildSprite(facing: number, size: SpriteSize, build: (sculptor: Sculptor) => void): Sprite {
  const { model, sculptor } = createSculptor();
  build(sculptor);

  return createTurnedSprites(model, 1, facing, size)[0];
}

function getSprite(key: string, create: () => Sprite): Sprite {
  let sprite = spriteCache.get(key);

  if (!sprite) {
    sprite = create();
    spriteCache.set(key, sprite);
  }

  return sprite;
}

function parseColour(colour: string): Colour {
  const value = parseInt(colour.slice(1), 16);

  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function mix(from: Colour, to: Colour, amount: number): Colour {
  return [
    from[0] + (to[0] - from[0]) * amount,
    from[1] + (to[1] - from[1]) * amount,
    from[2] + (to[2] - from[2]) * amount,
  ];
}

/** The pixels of a part of a blob, as four numbers each: red, green, blue and how much of it is there. */
function readPixels({ canvas, width, height }: Sprite): Uint8ClampedArray {
  return canvas.getContext('2d')!.getImageData(0, 0, width, height).data;
}

function getColour(pixels: Uint8ClampedArray, index: number): Colour {
  return [pixels[index * 4], pixels[index * 4 + 1], pixels[index * 4 + 2]];
}

/** How many pixels every pixel of the jelly is from its rim, which is 1 right at it. 0 for what isn't jelly. */
function measureDepths({ mask, width, height }: Sprite): Uint8Array {
  const depths = new Uint8Array(width * height);
  let front: number[] = [];

  for (let i = 0; i < depths.length; i++) {
    if (mask[i] === 1) {
      const x = i % width;
      const isAtRim =
        x === 0 ||
        x === width - 1 ||
        mask[i - 1] !== 1 ||
        mask[i + 1] !== 1 ||
        mask[i - width] !== 1 ||
        mask[i + width] !== 1;

      if (isAtRim) {
        depths[i] = 1;
        front.push(i);
      }
    }
  }

  for (let depth = 2; front.length; depth++) {
    const next: number[] = [];

    for (const i of front) {
      for (const j of [i - 1, i + 1, i - width, i + width]) {
        if (mask[j] === 1 && !depths[j]) {
          depths[j] = depth;
          next.push(j);
        }
      }
    }

    front = next;
  }

  return depths;
}

/** The box around the jelly on its sprite. */
function findBounds({ mask, width }: Sprite): { left: number; right: number; top: number; bottom: number } {
  const bounds = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };

  mask.forEach((value, i) => {
    if (value === 1) {
      bounds.left = Math.min(bounds.left, i % width);
      bounds.right = Math.max(bounds.right, i % width);
      bounds.top = Math.min(bounds.top, Math.floor(i / width));
      bounds.bottom = Math.max(bounds.bottom, Math.floor(i / width));
    }
  });

  return bounds;
}

/** A sprite while it is put together, of parts that are painted over each other. */
interface Canvas {
  width: number;
  height: number;
  image: ImageData;
  mask: Uint8Array;
  /** Paints over what is on a pixel, which stays visible through paint that is not opaque. */
  paint: (i: number, colour: Colour, opacity: number) => void;
}

function createCanvas({ width, height }: SpriteSize): Canvas {
  const image = new ImageData(width, height);
  const { data } = image;

  return {
    width,
    height,
    image,
    mask: new Uint8Array(width * height),
    paint(i, colour, opacity) {
      const below = data[i * 4 + 3] / 255;
      const total = opacity + below * (1 - opacity);

      if (i >= 0 && i < width * height && total > 0) {
        const share = opacity / total;
        data[i * 4] = data[i * 4] * (1 - share) + colour[0] * share;
        data[i * 4 + 1] = data[i * 4 + 1] * (1 - share) + colour[1] * share;
        data[i * 4 + 2] = data[i * 4 + 2] * (1 - share) + colour[2] * share;
        data[i * 4 + 3] = total * 255;
      }
    },
  };
}

/** The shadow on the floor, with the colour of the jelly in its middle. It gets smaller while the blob is in the air. */
function paintShadow({ width, height, paint }: Canvas, parts: BlobParts, jelly: Colour, size: SpriteSize): void {
  const shadowSize = Math.max(0.5, 1 - parts.hop / 60) * 1.1;
  const reachX = parts.radius * FLOOR_REACH.x * shadowSize;
  const reachY = parts.radius * FLOOR_REACH.y * shadowSize;

  for (let y = Math.floor(size.feetY - reachY); y <= size.feetY + reachY; y++) {
    for (let x = Math.floor(size.feetX - reachX); x <= size.feetX + reachX; x++) {
      const distance = Math.hypot((x + 0.5 - size.feetX) / reachX, (y + 0.5 - size.feetY) / reachY);

      if (distance < 1 && x >= 0 && x < width && y >= 0 && y < height) {
        paint(y * width + x, INK, SHADOW_OPACITY);

        if (distance < 0.62) {
          paint(y * width + x, jelly, TINT_OPACITY);
        }
      }
    }
  }
}

/** How a part of the jelly lets through what is behind it. */
interface Jelly {
  colour: Colour;
  /** 2 for the big blob, whose pixels are all twice as large. */
  scale: number;
  /** How much of what is behind it the jelly hides in its middle. */
  coreOpacity: number;
  /** Whether it has a round top, which is lighter where the light falls on it. */
  isRound: boolean;
  /** The pixels that are painted on it, which nothing shows through. */
  isPainted?: (i: number) => boolean;
  /** The pixels behind which something is stuck in it. */
  hasThing?: (i: number) => boolean;
}

/**
 * Paints a part of the jelly. It is see-through: least at its rim, where the eye looks along it, and most in its
 * middle. Light comes out of it again low on the side away from the lamp.
 */
function paintJelly(canvas: Canvas, body: Sprite, jelly: Jelly): void {
  const { width, height, paint, mask } = canvas;
  const { colour, scale, coreOpacity, isRound } = jelly;
  const depths = measureDepths(body);
  const bounds = findBounds(body);
  const clearDepth = CLEAR_DEPTH * scale;
  const middleX = (bounds.left + bounds.right) / 2;
  const middleY = (bounds.top + bounds.bottom) / 2;
  const halfWidth = Math.max(1, (bounds.right - bounds.left) / 2);
  const halfHeight = Math.max(1, (bounds.bottom - bounds.top) / 2);
  const outline = mix(colour, INK, OUTLINE_INK);

  for (let i = 0; i < width * height; i++) {
    if (body.mask[i] === 2 && !jelly.hasThing?.(i)) {
      paint(i, outline, RIM_OPACITY);
      mask[i] ||= 2;
    }

    if (body.mask[i] !== 1 || jelly.isPainted?.(i)) {
      continue;
    }

    // Where the pixel is on the jelly: -1 at its left and top, and 1 at its right and bottom.
    const across = ((i % width) - middleX) / halfWidth;
    const down = (Math.floor(i / width) - middleY) / halfHeight;
    const light = -across * 0.45 - down * 0.75;
    const tone = !isRound ? -0.06 : light > 0.42 ? 0.26 : light > -0.3 ? 0.08 : -0.08;
    const isRim = depths[i] <= scale;
    const isLightComingOut = isRound && !isRim && depths[i] <= 2 * scale && light < -0.42;
    const toned = tone > 0 ? mix(colour, WHITE, tone) : mix(colour, INK, -tone);
    const shaded = isLightComingOut ? mix(colour, WHITE, 0.5) : isRim ? mix(toned, INK, 0.16) : toned;
    const clearness = Math.min(1, (depths[i] - 1) / clearDepth);
    const opacity = RIM_OPACITY + (coreOpacity - RIM_OPACITY) * clearness;
    paint(i, shaded, (isLightComingOut ? Math.min(opacity, 0.85) : opacity) * (jelly.hasThing?.(i) ? THING_COVER : 1));
    mask[i] = 1;
  }

  if (!isRound) {
    return;
  }

  // The shine of a lamp on the top of the jelly, at the side that the light comes from
  const shineX = Math.round(middleX - halfWidth * 0.46);
  const shineY = Math.round(bounds.top + halfHeight * 0.5);
  const shine: [x: number, y: number, width: number, height: number, opacity: number][] = [
    [0, 0, 2 * scale, scale, 0.95],
    [-scale, scale, scale, 2 * scale, 0.95],
    [2 * scale + 1, -scale, scale, scale, 0.75],
  ];

  for (const [left, top, shineWidth, shineHeight, opacity] of shine) {
    for (let j = 0; j < shineWidth * shineHeight; j++) {
      const i = (shineY + top + Math.floor(j / shineWidth)) * width + shineX + left + (j % shineWidth);

      if (depths[i] > scale && !jelly.isPainted?.(i)) {
        paint(i, WHITE, opacity);
      }
    }
  }

  for (const [across, down] of BUBBLES.slice(0, scale > 1 ? BUBBLES.length : 2)) {
    const x = Math.round(middleX + across * halfWidth);
    const y = Math.round(middleY + down * halfHeight);

    for (let j = 0; j < scale * scale; j++) {
      const i = (y + Math.floor(j / scale)) * width + x + (j % scale);

      if (depths[i] > scale && !jelly.isPainted?.(i) && !jelly.hasThing?.(i)) {
        // The top of a bubble catches the light.
        paint(i, WHITE, j === 0 && scale > 1 ? 0.8 : BUBBLE_OPACITY);
      }
    }
  }
}

/**
 * Bubbles of air in the jelly: where each is on it, from -1 at its left and top to 1 at its right and bottom. The big
 * blob has them all.
 */
const BUBBLES: Vector[] = [
  [0.42, 0.3],
  [-0.3, 0.6],
  [0.12, -0.2],
  [0.6, -0.05],
];

const BUBBLE_OPACITY = 0.38;

/** Paints the pixels of a part as they are. */
function paintPart({ paint, mask }: Canvas, part: Sprite, pixels = readPixels(part)): void {
  part.mask.forEach((value, i) => {
    if (pixels[i * 4 + 3] > 0) {
      paint(i, getColour(pixels, i), pixels[i * 4 + 3] / 255);
      mask[i] ||= value;
    }
  });
}

/**
 * Puts the parts of a blob together on one sprite, from the floor up: its shadow, the thin jelly at its foot, the things
 * that are stuck in it, the jelly around those with its face, and what is around it.
 */
function composeBlob(parts: BlobParts, jelly: string, facing: number, size: SpriteSize): Sprite {
  const dome = buildSprite(facing, size, parts.addDome);
  const painted = buildSprite(facing, size, (sculptor) => {
    parts.addDome(sculptor);
    parts.addFace(sculptor);
  });
  const things = parts.addThings && buildSprite(facing, size, parts.addThings);
  const thingPixels = things && readPixels(things);
  const domePixels = readPixels(dome);
  const paintedPixels = readPixels(painted);
  const colour = parseColour(jelly);
  const scale = parts.isBig ? 2 : 1;
  const canvas = createCanvas(size);
  const hasThing = (i: number) => thingPixels !== null && thingPixels[i * 4 + 3] > 0;
  const isPainted = (i: number) =>
    [0, 1, 2].some((j) => Math.abs(paintedPixels[i * 4 + j] - domePixels[i * 4 + j]) > 2);

  paintShadow(canvas, parts, colour, size);
  paintJelly(canvas, buildSprite(facing, size, parts.addPuddle), {
    colour,
    scale,
    coreOpacity: PUDDLE_OPACITY,
    isRound: false,
  });

  // What is in the jelly takes on some of its colour, and what sticks out of it has its own.
  things?.mask.forEach((value, i) => {
    if (value && thingPixels) {
      const thing = getColour(thingPixels, i);
      canvas.paint(i, dome.mask[i] === 1 ? mix(colour, thing, THING_SHARE) : thing, 1);
      canvas.mask[i] = 1;
    }
  });

  paintJelly(canvas, dome, { colour, scale, coreOpacity: CORE_OPACITY, isRound: true, isPainted, hasThing });

  dome.mask.forEach((value, i) => {
    if (value === 1 && isPainted(i)) {
      canvas.paint(i, getColour(paintedPixels, i), 1);
    }
  });

  if (parts.addEffects) {
    paintPart(canvas, buildSprite(facing, size, parts.addEffects));
  }

  const { canvas: element, context } = createSpriteCanvas(size.width, size.height);
  context.putImageData(canvas.image, 0, 0);

  return { canvas: element, width: size.width, height: size.height, mask: canvas.mask };
}

export function getBlobSprite(look: BlobLook, facing: number, stance: BlobStance, isBig: boolean): Sprite {
  return getSprite(JSON.stringify(['blob', look, facing, stance, isBig]), () =>
    composeBlob(createBlobParts(look, stance, isBig), look.jelly, facing, isBig ? BIG_BLOB_SIZE : BLOB_SIZE),
  );
}

/** A thing with its middle where the feet of the sprite are, PART_REST_HEIGHT above the floor. */
export function getLostThingSprite(thing: LostThing, frame: number): Sprite {
  return getSprite(`thing|${thing}|${frame}`, () =>
    buildSprite(0, THING_SIZE, (sculptor) =>
      buildLostThing(sculptor, thing, frame, { x: 0.5, y: 0.5, z: PART_REST_HEIGHT }),
    ),
  );
}

/** A snack with its middle where the feet of the sprite are. */
export function getSnackSprite(snack: Snack): Sprite {
  return getSprite(`snack|${snack}`, () =>
    buildSprite(0, THING_SIZE, (sculptor) => buildSnack(sculptor, snack, { x: 0.5, y: 0.5, z: PART_REST_HEIGHT })),
  );
}
