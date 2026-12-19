import { mixColours, shadeColour, withAlpha } from '../../drawing/colour';
import { drawLine, fillEllipse, fillPolygon } from '../../drawing/pixels';
import { SNOW } from '../../drawing/snow';
import { getGroundStyles } from '../../drawing/snowyGround';
import { createRandom } from '../../random';
import { drawRows, fill, wrap } from '../../drawing/paint';
import type { Context2D, Vector } from '../../types';
import { LINE_X, WATER } from './lake';
import { getBedHeight } from './landscape';
import {
  countInView,
  createLakeLayer,
  dim,
  getWaterColour,
  HORIZON,
  isInView,
  listColumns,
  PICTURE,
  type Setting,
} from './paint';

// The surface of the lake: waves with water lilies, or ice with a hole that was broken in it.

export const ICE_THICKNESS = 13;
const HOLE_HALF_WIDTH = 19;

const LILY = '#57a85a';
const BLOSSOM = '#f7a8c4';
const INK = '#1b1730';

/** In front of the surface at y, as seen from above. */
const LILIES = [
  { x: 106, y: -4, radius: 8, hasBlossom: true },
  { x: 197, y: -3, radius: 10, hasBlossom: false },
  { x: 216, y: -6, radius: 7, hasBlossom: true },
  { x: 246, y: -4, radius: 9, hasBlossom: true },
  { x: 281, y: -5, radius: 8, hasBlossom: false },
  { x: 304, y: -3, radius: 10, hasBlossom: true },
  { x: 333, y: -5, radius: 8, hasBlossom: false },
  { x: 356, y: -4, radius: 9, hasBlossom: true },
];

const FROG = ['..gg..gg.', '.gwkggwkg', '.gggggggg', 'ggddddddg', 'glllllll.', 'gg.gg.ggg'];
const FROG_COLOURS = { g: '#7cc142', d: '#4f8f2f', l: '#d9efa0', w: '#fffdf6', k: INK };

const DUCK = [
  '.......ggg...',
  '......gggkg..',
  '......gggggoo',
  '......ggggoo.',
  'b.....www....',
  'bbbbbbbbbb...',
  'abbaaabbbbb..',
  '.aaaaaabbbb..',
  '..aaaaabbb...',
];
const DUCK_COLOURS = { g: '#2f8f6b', k: '#fffdf6', o: '#f2a13a', w: '#fffdf6', b: '#c9a27c', a: '#9a7350' };

const random = createRandom(41);

/** Flakes for as much air as there is in the picture. They are repeated in the rest of a larger sky. */
const SNOWFLAKES = Array.from({ length: 42 }, () => ({
  x: random() * PICTURE.width,
  y: random() * -PICTURE.top,
  speed: 7 + random() * 9,
  isLarge: random() < 0.3,
}));

const ICE_BUBBLES = Array.from({ length: 60 }, () => ({
  x: -170 + Math.floor(random() * 620),
  y: 4 + Math.floor(random() * 6),
}));

/** How much the surface is above or below its middle. */
export function getWaveHeight(x: number, { hasSnow, now }: Setting): number {
  return hasSnow ? 1 : Math.round(Math.sin(x * 0.09 + now * 1.5) * 0.9 + Math.sin(x * 0.21 - now * 1.1) * 0.7);
}

function drawLily(context: Context2D, setting: Setting, lily: (typeof LILIES)[number]): void {
  const { x, radius, hasBlossom } = lily;
  const y = lily.y + getWaveHeight(x, setting) * 0.5;
  const colour = dim(LILY, setting, 0.45);
  fillEllipse(context, x, y + 1, radius, 2, shadeColour(colour, -0.4));
  fillEllipse(context, x, y, radius, 2, colour);
  fillEllipse(context, x - 1, y - 1, radius - 3, 1, shadeColour(colour, 0.2));
  fill(context, x + 2, y, radius - 2, 1, shadeColour(colour, -0.25));

  if (hasBlossom) {
    const petal = dim(BLOSSOM, setting, 0.35);
    fill(context, x - 4, y - 4, 7, 3, petal);
    fill(context, x - 3, y - 6, 5, 2, shadeColour(petal, 0.3));
    fill(context, x - 1, y - 7, 1, 1, shadeColour(petal, 0.5));
    fill(context, x - 2, y - 3, 3, 1, '#ffd84a');
  }
}

/** The stems go down to where the plants grow. */
export function drawLilyStems(context: Context2D, setting: Setting): void {
  if (setting.hasSnow) {
    return;
  }

  for (const { x } of LILIES.filter((lily) => isInView(lily.x, setting))) {
    for (let y = 2; y < WATER.depth - getBedHeight(x) + 2; y++) {
      const sway = Math.sin(y * 0.05 + setting.now * 0.7 + x) * Math.sin((y / WATER.depth) * Math.PI) * 5;
      fill(context, x + sway, y, 1, 1, mixColours(LILY, getWaterColour(setting, y), 0.5));
    }
  }
}

/** A duck that swims back and forth, with its feet below the surface. */
function drawDuck(context: Context2D, setting: Setting): void {
  const { now } = setting;
  const distance = (now * 5) % 90;
  const direction = distance < 45 ? 1 : -1;
  const x = Math.round(172 + (direction === 1 ? distance : 90 - distance) * 1.2);
  const y = -7 + getWaveHeight(x, setting);
  const step = Math.round(Math.sin(now * 5) * 2);
  fill(context, x + 5 + step, y + 8, 1, 4, '#d9822f');
  fill(context, x + 8 - step, y + 8, 1, 4, '#d9822f');
  fill(context, x + 4 + step, y + 11, 3, 1, '#f2a13a');
  fill(context, x + 7 - step, y + 11, 3, 1, '#f2a13a');
  drawRows(context, DUCK, DUCK_COLOURS, { x, y }, direction);
}

/** Short dashes of light that come and go on open water. */
function drawGlints(context: Context2D, setting: Setting): void {
  const { sky, now, view } = setting;

  for (let i = 0; i < countInView(26, setting); i++) {
    const x = view.left + ((i * 67 + 13) % view.width);
    const y = HORIZON + 3 + ((i * 5) % 10);
    const glow = Math.sin(now * 1.4 + i * 2.3);

    if (glow > 0) {
      fill(context, x + glow * 3, y, 4 + (i % 4), 1, withAlpha(mixColours(sky.bottom, '#ffffff', 0.6), glow * 0.55));
    }
  }
}

function drawWaves(context: Context2D, setting: Setting): void {
  drawGlints(context, setting);
  const { now } = setting;
  const foam = dim('#e2fbff', setting, 0.4);
  const light = withAlpha(dim('#a4ecf5', setting, 0.4), 0.5);

  for (const x of listColumns(setting)) {
    const height = getWaveHeight(x, setting);
    fill(context, x, height, 1, 1, foam);
    fill(context, x, height + 1, 1, 3, light);
    fill(context, x, height + 4, 1, 1 + Math.round(1 + Math.sin(x * 0.3 + now)), withAlpha('#a4ecf5', 0.2));
  }

  LILIES.filter(({ x }) => isInView(x, setting)).forEach((lily) => drawLily(context, setting, lily));
  drawRows(context, FROG, FROG_COLOURS, { x: 193, y: -9 + getWaveHeight(197, setting) * 0.5 });
  drawDuck(context, setting);
}

/** A block of ice with a light top and a dark side. */
function drawBlock(context: Context2D, ice: string, x: number, y: number, width: number, height: number): void {
  const top: Vector[] = [
    [x, y],
    [x + width * 0.35, y - 3],
    [x + width, y - 2],
    [x + width * 0.7, y + 1],
  ];
  const front: Vector[] = [
    [x, y],
    [x + width * 0.7, y + 1],
    [x + width * 0.66, y + height],
    [x + 1, y + height - 1],
  ];
  const side: Vector[] = [
    [x + width * 0.7, y + 1],
    [x + width, y - 2],
    [x + width - 1, y + height - 2],
    [x + width * 0.66, y + height],
  ];
  fillPolygon(context, front, mixColours(ice, '#5fb0d6', 0.35));
  fillPolygon(context, side, mixColours(ice, '#2f7fae', 0.5));
  fillPolygon(context, top, shadeColour(ice, 0.65));
  drawLine(context, front[0], front[1], '#f6fdff');
}

/** The half of the hole behind the cut through the ice, seen from above. */
function drawHole(context: Context2D, setting: Setting, ice: string): void {
  context.save();
  context.beginPath();
  context.rect(setting.view.left, HORIZON, setting.view.width, 1 - HORIZON);
  context.clip();
  fillEllipse(context, LINE_X, 0, HOLE_HALF_WIDTH + 4, 9, shadeColour(ice, 0.75));
  fillEllipse(context, LINE_X, 0, HOLE_HALF_WIDTH + 1, 8, mixColours(ice, '#4d9cc4', 0.6));
  fillEllipse(context, LINE_X, 2, HOLE_HALF_WIDTH - 1, 7, getWaterColour(setting, 30));
  context.restore();
}

/** How far the edge of the ice goes into the hole, for every row. It is broken, and not sawn. */
function getEdge(row: number, direction: 1 | -1): number {
  return HOLE_HALF_WIDTH + Math.round(Math.sin(row * 1.1 + direction) * 1.6 + (row > 8 ? (row - 8) * 1.3 : 0));
}

/** The ice from the side, with the light of the sky in its top and the water through its bottom. */
function drawSlab(context: Context2D, setting: Setting, ice: string, direction: 1 | -1): void {
  const { left, width } = setting.view;
  const end = direction === 1 ? left + width : left;
  const deep = getWaterColour(setting, 10);

  for (let i = 0; i < ICE_THICKNESS; i++) {
    const edge = LINE_X + direction * getEdge(i, direction);
    const colour = mixColours(shadeColour(ice, 0.5 - i * 0.05), deep, (i / ICE_THICKNESS) ** 1.5 * 0.62);
    fill(context, Math.min(edge, end), i, Math.abs(end - edge), 1, colour);

    // The broken side catches the light.
    fill(context, edge - (direction === 1 ? 0 : 3), i, 3, 1, shadeColour(colour, i % 4 === 3 ? 0.25 : 0.6));
  }

  // It is not as thick everywhere.
  for (const x of listColumns(setting)) {
    if ((x - LINE_X) * direction > HOLE_HALF_WIDTH + 8) {
      const extra = Math.round(Math.sin(x * 0.17) * 1.5 + Math.sin(x * 0.43) + 1.4);
      fill(context, x, ICE_THICKNESS, 1, Math.max(0, extra), mixColours(ice, deep, 0.6));
      fill(context, x, ICE_THICKNESS + Math.max(0, extra), 1, 1, withAlpha('#d9f6ff', 0.35));
    }
  }
}

function drawCracks(context: Context2D, ice: string): void {
  const crack = shadeColour(ice, 0.75);

  for (const direction of [-1, 1]) {
    const toPoint = (distance: number, y: number): Vector => [LINE_X + direction * distance, y];

    for (const points of [
      [toPoint(27, 1), toPoint(31, 5), toPoint(29, 9)],
      [toPoint(31, 5), toPoint(37, 7), toPoint(40, 11)],
      [toPoint(56, 1), toPoint(53, 6), toPoint(57, 10)],
      [toPoint(84, 2), toPoint(88, 5), toPoint(86, 8)],
    ]) {
      drawLine(context, points[0], points[1], crack);
      drawLine(context, points[1], points[2], crack);
    }
  }

  for (const { x, y } of ICE_BUBBLES) {
    if (Math.abs(x - LINE_X) > HOLE_HALF_WIDTH + 6) {
      fill(context, x, y, 1 + (x % 2), 1, withAlpha('#ffffff', 0.65));
    }
  }
}

/** Snow lies on the ice in drifts, except around the hole. */
function drawDrifts(context: Context2D, setting: Setting): void {
  const snow = dim(SNOW, setting, 0.45);

  for (const x of listColumns(setting)) {
    const distance = Math.abs(x - LINE_X) - HOLE_HALF_WIDTH - 5;

    if (distance > 0) {
      const height = Math.min(distance * 0.5, 5 + Math.sin(x * 0.06) * 2 + Math.sin(x * 0.17 + 2) * 1.2);
      const top = -Math.round(height);
      fill(context, x, top, 1, -top + 2, snow);
      fill(context, x, top, 1, 1, shadeColour(snow, 0.6));
      fill(context, x, 1, 1, 1, shadeColour(snow, -0.14));
    }
  }

  for (const { x, y, width } of [
    { x: 96, y: -10, width: 18 },
    { x: 182, y: -9, width: 28 },
    { x: 226, y: -11, width: 22 },
    { x: 274, y: -9, width: 25 },
    { x: 322, y: -11, width: 19 },
  ]) {
    fill(context, x, y, width, 1, shadeColour(snow, 0.4));
    fill(context, x + 3, y + 1, width - 5, 1, snow);
  }
}

const drawStillIce = createLakeLayer((context, setting) => {
  const ice = dim(getGroundStyles(true).water.colour, setting, 0.4);
  drawHole(context, setting, ice);
  drawDrifts(context, setting);
  drawSlab(context, setting, ice, -1);
  drawSlab(context, setting, ice, 1);
  drawCracks(context, ice);

  // The pieces that were broken out
  drawBlock(context, ice, LINE_X - 43, -6, 15, 8);
  drawBlock(context, ice, LINE_X - 33, -3, 11, 5);
  drawBlock(context, ice, LINE_X + 25, -5, 12, 7);
  drawBlock(context, ice, LINE_X + 34, -4, 16, 6);
  drawBlock(context, ice, LINE_X + 32, -10, 11, 6);
});

function drawFloatingIce(context: Context2D, setting: Setting): void {
  const ice = getGroundStyles(true).water.colour;
  const { now } = setting;
  fill(context, LINE_X - HOLE_HALF_WIDTH + 2, 1, HOLE_HALF_WIDTH * 2 - 4, 1, withAlpha('#e2fbff', 0.8));
  fill(context, LINE_X - HOLE_HALF_WIDTH + 2, 2, HOLE_HALF_WIDTH * 2 - 4, 2, withAlpha('#a4ecf5', 0.3));

  for (const { x, width, start } of [
    { x: LINE_X - 15, width: 7, start: 0 },
    { x: LINE_X + 8, width: 6, start: 2 },
  ]) {
    const y = Math.round(Math.sin(now * 1.3 + start) * 0.8);
    fill(context, x, y, width, 2, shadeColour(ice, 0.7));
    fill(context, x + 1, y + 2, width - 2, 2, withAlpha(shadeColour(ice, 0.2), 0.75));
  }
}

function drawSnowfall(context: Context2D, { now, view }: Setting): void {
  const width = PICTURE.width;
  const height = -PICTURE.top;
  const firstLeft = Math.floor(view.left / width) * width;

  for (const { x, y, speed, isLarge } of SNOWFLAKES) {
    const size = isLarge ? 2 : 1;
    const colour = withAlpha('#ffffff', isLarge ? 0.9 : 0.65);
    const flakeLeft = firstLeft + wrap(x + Math.sin(now * 0.8 + y) * 5 + now * 3, width);
    const flakeTop = wrap(y + now * speed, height) - height;

    for (let left = flakeLeft; left < view.left + view.width; left += width) {
      for (let top = flakeTop; top > view.top - size; top -= height) {
        fill(context, left, top, size, size, colour);
      }
    }
  }
}

/** The ice that everything in the hole goes in front of. */
export function drawBackSurface(context: Context2D, setting: Setting): void {
  if (setting.hasSnow) {
    drawStillIce(context, setting);
  }
}

export function drawFrontSurface(context: Context2D, setting: Setting): void {
  if (setting.hasSnow) {
    drawFloatingIce(context, setting);
    drawSnowfall(context, setting);
  } else {
    drawWaves(context, setting);
  }
}
