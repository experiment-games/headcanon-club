import { createSpriteCanvas } from '../../drawing/canvas';
import { shadeColour } from '../../drawing/colour';
import { outlineImage } from '../../drawing/pixels';
import { fill, isDithered } from '../../drawing/paint';
import type { Context2D, Point } from '../../types';
import { MOUTH_DISTANCE } from './lake';

// Every fish is drawn column by column: a body with a dark back and a light belly, which bends while it swims.

/** The frames of one swing of the tail, and back. */
const FRAME_COUNT = 8;

const SIZE = { width: 36, height: 26 };
const CENTRE: Point = { x: 18, y: 13 };

const TAIL_LENGTH = 7;
const BODY_START = -MOUTH_DISTANCE + TAIL_LENGTH;
const BODY_LENGTH = MOUTH_DISTANCE - BODY_START;

const EYE_ALONG = 0.8;
const GILL_ALONG = 0.64;

const INK = '#1b1730';

interface FishLook {
  back: string;
  side: string;
  belly: string;
  fin: string;
  mark: string;
  /** In pixels. */
  height: number;
  /** Whether a place on its side has the colour of the mark. Along goes from the tail (0) to the nose (1). */
  hasMark: (along: number, across: number) => boolean;
}

const FISH_LOOKS: FishLook[] = [
  // A koi with patches
  {
    back: '#d9622b',
    side: '#f58a3c',
    belly: '#ffe2bd',
    fin: '#ffb070',
    mark: '#fff6ea',
    height: 11,
    hasMark: (along, across) => across < 0.45 && Math.sin(along * 13 + across * 1.5) > 0.35,
  },
  // A high one with stripes
  {
    back: '#d99a26',
    side: '#ffcf4d',
    belly: '#fff3c2',
    fin: '#f29a3d',
    mark: '#b96a22',
    height: 14,
    hasMark: (along, across) => across < 0.6 && [0.25, 0.48].some((place) => Math.abs(along - place) < 0.05),
  },
  // A slender one with a band
  {
    back: '#a4567f',
    side: '#ee8fb4',
    belly: '#fff0f6',
    fin: '#d9709c',
    mark: '#ff5f8f',
    height: 9,
    hasMark: (along, across) => Math.abs(across + 0.05) < 0.22 && along < 0.75,
  },
  // A perch with bars
  {
    back: '#47772c',
    side: '#93c548',
    belly: '#f3f5c0',
    fin: '#ee7a43',
    mark: '#3f6a2c',
    height: 12,
    hasMark: (along, across) => across < 0.35 && Math.sin(along * 24) > 0.55,
  },
];

/** Half the height of the body at a place along it, as a part of its largest height. */
function getGirth(along: number): number {
  return Math.sin(Math.PI * (0.13 + along * 0.76)) ** 0.85;
}

/** How far a column is moved up or down. The tail swings the furthest. */
function getBend(along: number, frame: number): number {
  return Math.round(Math.sin((frame / FRAME_COUNT) * Math.PI * 2 - (1 - along) * 2.4) * 1.9 * (1 - along));
}

function getScaleColour(look: FishLook, x: number, y: number, along: number, across: number): string {
  if (look.hasMark(along, across)) {
    return look.mark;
  }

  if (across < 0) {
    return isDithered(x, y, (-across - 0.15) * 1.7) ? look.back : look.side;
  }

  // Scales
  const colour = isDithered(x, y, (across - 0.2) * 2) ? look.belly : look.side;

  return (x + y * 2) % 5 === 0 && across < 0.4 ? shadeColour(colour, 0.22) : colour;
}

function drawTail(context: Context2D, { fin }: FishLook, frame: number): void {
  for (let i = 0; i < TAIL_LENGTH; i++) {
    const x = CENTRE.x + BODY_START - i;
    const middle = CENTRE.y + getBend(-i * 0.05, frame);
    const spread = 1.5 + i * 0.85;
    const notch = Math.max(0, i - 3);

    for (let offset = -Math.round(spread); offset <= spread; offset++) {
      if (Math.abs(offset) >= notch) {
        fill(context, x, middle + offset, 1, 1, shadeColour(fin, (offset + i) % 2 ? -0.16 : 0.08));
      }
    }
  }
}

/** The fins above and below the body, behind it. */
function drawFins(context: Context2D, { fin, height }: FishLook, frame: number): void {
  for (let i = 0; i < BODY_LENGTH; i++) {
    const along = i / (BODY_LENGTH - 1);
    const girth = (getGirth(along) * height) / 2;
    const middle = CENTRE.y + getBend(along, frame);
    const x = CENTRE.x + BODY_START + i;
    const colour = shadeColour(fin, i % 2 ? -0.18 : 0.05);

    if (along > 0.22 && along < 0.72) {
      const finHeight = Math.round(4 * Math.sin(((along - 0.22) / 0.5) * Math.PI * 0.8 + 0.5));
      fill(context, x, middle - girth - finHeight, 1, finHeight + 2, colour);
    }

    if (along > 0.12 && along < 0.36) {
      const finHeight = Math.round(3.4 * (1 - Math.abs(along - 0.22) / 0.16));
      fill(context, x, middle + girth - 1, 1, Math.max(0, finHeight) + 1, colour);
    }
  }
}

function drawBody(context: Context2D, look: FishLook, frame: number): void {
  for (let i = 0; i < BODY_LENGTH; i++) {
    const along = i / (BODY_LENGTH - 1);
    const girth = Math.max(1, (getGirth(along) * look.height) / 2);
    const x = CENTRE.x + BODY_START + i;
    const middle = CENTRE.y + getBend(along, frame);

    for (let offset = -Math.round(girth); offset < Math.round(girth); offset++) {
      const across = (offset + 0.5) / girth;
      fill(context, x, middle + offset, 1, 1, getScaleColour(look, x, middle + offset, along, across));
    }
  }
}

function drawHead(context: Context2D, look: FishLook, frame: number): void {
  const toX = (along: number) => Math.round(CENTRE.x + BODY_START + along * (BODY_LENGTH - 1));
  const eyeX = toX(EYE_ALONG);
  const eyeY = CENTRE.y - 2;
  fill(context, eyeX - 1, eyeY, 3, 3, '#fffdf6');
  fill(context, eyeX, eyeY, 2, 3, INK);
  fill(context, eyeX, eyeY, 1, 1, '#fffdf6');

  // Gills, the mouth, and a fin on its side that paddles
  const gillX = toX(GILL_ALONG);
  fill(context, gillX, CENTRE.y - 2, 1, 4, shadeColour(look.side, -0.32));
  fill(context, gillX - 1, CENTRE.y - 3, 1, 1, shadeColour(look.side, -0.32));
  fill(context, toX(1) - 1, CENTRE.y + 1, 2, 1, INK);
  const paddle = Math.round(Math.sin((frame / FRAME_COUNT) * Math.PI * 2));

  for (let i = 0; i < 4; i++) {
    fill(context, gillX - 2 - i, CENTRE.y + 1 + Math.round(i * 0.5 * paddle), 1, 3 - Math.floor(i / 2), look.fin);
  }
}

const spriteCache = new Map<string, HTMLCanvasElement>();

function getFishSprite(kind: number, frame: number): HTMLCanvasElement {
  const key = `${kind}|${frame}`;
  let canvas = spriteCache.get(key);

  if (!canvas) {
    const sprite = createSpriteCanvas(SIZE.width, SIZE.height);
    const look = FISH_LOOKS[kind];
    drawTail(sprite.context, look, frame);
    drawFins(sprite.context, look, frame);
    drawBody(sprite.context, look, frame);
    drawHead(sprite.context, look, frame);
    outlineImage(sprite.canvas);
    canvas = sprite.canvas;
    spriteCache.set(key, canvas);
  }

  return canvas;
}

export interface FishPose {
  kind: number;
  direction: 1 | -1;
  /** How often the tail went back and forth since it started. */
  swings: number;
  /** In steps of 90 degrees: 1 has its nose up, and -1 has it down. */
  turn?: 0 | 1 | -1;
}

/** Draws a fish around a point. */
export function drawFishSprite(
  context: Context2D,
  { x, y }: Point,
  { kind, direction, swings, turn = 0 }: FishPose,
): void {
  const frame = Math.floor((((swings % 1) + 1) % 1) * FRAME_COUNT);
  context.save();
  context.translate(Math.round(x), Math.round(y));
  context.scale(direction, 1);
  context.rotate((-turn * Math.PI) / 2);
  context.drawImage(getFishSprite(kind, frame), -CENTRE.x, -CENTRE.y);
  context.restore();
}
