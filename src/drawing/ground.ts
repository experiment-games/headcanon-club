import { createRandom } from '../random';
import type { Context2D, GroundKind, Vector } from '../types';
import { mixColours, shadeColour } from './colour';
import type { FloorSurface } from './floors';
import { drawLine, fillEllipse } from './pixels';

export interface GroundStyle {
  /** What it looks like from far away. */
  colour: string;
  /** The colour of its side, where the ground ends or is next to water. */
  edge: string;
  /** The colour of its steps. Ground without this slopes evenly. */
  steps?: string;
  draw: (surface: FloorSurface) => void;
}

const EARTH = '#8a6244';
const GRASS = '#6fb35c';
const FLOWER_COLOURS = ['#fffdf6', '#ffd84a', '#f7a8c4'];
const BLADE_COUNT = 13;

const GRAVEL = '#d8c7a3';
const STONE = '#a7a5b8';
const PEBBLE_COUNT = 9;

/** The middle of every stone in tiles, and its size in pixels. */
export const STONES = [
  { x: 0.27, y: 0.27, radiusX: 5, radiusY: 2 },
  { x: 0.76, y: 0.24, radiusX: 4, radiusY: 2 },
  { x: 0.24, y: 0.76, radiusX: 4, radiusY: 2 },
  { x: 0.73, y: 0.73, radiusX: 5, radiusY: 2 },
];

const STONE_STEP = '#c2bcd3';
const SLAB = '#e0d2b8';
const SAND = '#eed9a4';
const WATER = '#4fb2dc';
const WATER_LILY = '#4c9f5b';
const SEA = '#3fc1cf';
const PLANK = '#b98552';

const ASPHALT = '#45435f';
const PAVING = '#76728f';

const PLATE = '#9c8a86';

/** The stone of the quays in the storm drains under the night city, and the moss in its seams. */
const QUAY = '#5f5c7c';
const QUAY_MOSS = '#3f8f76';
const BRASS_PLATE = '#b8925f';

/** The lights of the city that shine in the puddles. */
const NEON_GLINTS = ['#ff6fae', '#5ef2ff', '#b58cff', '#ffc94d'];

/** Every tile has its own details, which are always in the same place. */
export function createTileRandom({ tile }: FloorSurface, factorX: number, factorY: number, seed: number): () => number {
  return createRandom(tile ? tile.x * factorX + tile.y * factorY + seed : seed);
}

/** A random pixel on the tile, at least a margin away from its sides. */
export function pickPixel({ toScreen }: FloorSurface, random: () => number, margin: number): Vector {
  const size = 1 - margin * 2;
  const [x, y] = toScreen(margin + random() * size, margin + random() * size);

  return [Math.round(x), Math.round(y)];
}

function drawFlower(context: Context2D, [x, y]: Vector, colour: string): void {
  context.fillStyle = colour;
  context.fillRect(x - 1, y, 3, 1);
  context.fillRect(x, y - 1, 1, 3);
}

export function drawGrass(surface: FloorSurface): void {
  const { context, fill } = surface;
  const random = createTileRandom(surface, 31, 97, 5);
  fill(0, GRASS);

  for (let i = 0; i < BLADE_COUNT; i++) {
    const [x, y] = pickPixel(surface, random, 0.08);
    context.fillStyle = shadeColour(GRASS, random() < 0.5 ? -0.2 : 0.2);
    context.fillRect(x, y - 1, 1, 2);
  }

  if (random() < 0.45) {
    const pixel = pickPixel(surface, random, 0.2);
    drawFlower(context, pixel, FLOWER_COLOURS[Math.floor(random() * FLOWER_COLOURS.length)]);
  }
}

export function drawGardenPath(surface: FloorSurface): void {
  const { context, fill, toScreen } = surface;
  const random = createTileRandom(surface, 53, 17, 9);
  fill(0, GRAVEL);

  for (let i = 0; i < PEBBLE_COUNT; i++) {
    const [x, y] = pickPixel(surface, random, 0.08);
    context.fillStyle = shadeColour(GRAVEL, random() < 0.5 ? -0.18 : 0.3);
    context.fillRect(x, y, 1, 1);
  }

  for (const { x, y, radiusX, radiusY } of STONES) {
    const [screenX, screenY] = toScreen(x, y).map(Math.round);
    const colour = shadeColour(STONE, random() * 0.24 - 0.08);
    fillEllipse(context, screenX, screenY + 1, radiusX, radiusY, shadeColour(STONE, -0.38));
    fillEllipse(context, screenX, screenY, radiusX, radiusY, colour);
    fillEllipse(context, screenX - 1, screenY - 1, radiusX - 2, 1, shadeColour(colour, 0.18));
  }
}

function drawPlaza(surface: FloorSurface): void {
  const { context, fill, toScreen } = surface;
  const random = createTileRandom(surface, 41, 67, 3);
  fill(0, shadeColour(SLAB, random() * 0.16 - 0.08));
  const line = shadeColour(SLAB, -0.2);
  drawLine(context, toScreen(0, 0), toScreen(1, 0), line);
  drawLine(context, toScreen(0, 0), toScreen(0, 1), line);
}

function drawSand(surface: FloorSurface): void {
  const { context, fill } = surface;
  const random = createTileRandom(surface, 29, 71, 13);
  fill(0, SAND);

  for (let i = 0; i < PEBBLE_COUNT; i++) {
    const [x, y] = pickPixel(surface, random, 0.08);
    context.fillStyle = shadeColour(SAND, random() < 0.6 ? -0.13 : 0.4);
    context.fillRect(x, y, 1, 1);
  }
}

function drawWater(surface: FloorSurface): void {
  const { context, fill } = surface;
  const random = createTileRandom(surface, 37, 59, 21);
  fill(0, WATER);

  for (let i = 0; i < 3; i++) {
    const [x, y] = pickPixel(surface, random, 0.2);
    context.fillStyle = shadeColour(WATER, random() < 0.5 ? 0.3 : -0.12);
    context.fillRect(x - 2, y, 3 + Math.floor(random() * 4), 1);
  }

  if (random() < 0.1) {
    const [x, y] = pickPixel(surface, random, 0.35);
    fillEllipse(context, x, y, 4, 2, WATER_LILY);
    drawFlower(context, [x + 1, y - 1], FLOWER_COLOURS[2]);
  }
}

function drawSea(surface: FloorSurface): void {
  const { context, fill } = surface;
  const random = createTileRandom(surface, 37, 59, 27);
  fill(0, SEA);

  for (let i = 0; i < 3; i++) {
    const [x, y] = pickPixel(surface, random, 0.2);
    context.fillStyle = shadeColour(SEA, random() < 0.5 ? 0.4 : -0.14);
    context.fillRect(x - 3, y, 2, 1);
    context.fillRect(x - 1, y - 1, 3, 1);
    context.fillRect(x + 2, y, 2, 1);
  }
}

function drawJetty({ context, fill, toScreen }: FloorSurface): void {
  fill(0, PLANK);

  for (let i = 0; i < 4; i++) {
    drawLine(context, toScreen(i / 4, 0), toScreen(i / 4, 1), shadeColour(PLANK, -0.25));
  }
}

/** A road that is always wet, so that the lights of the city shine in it. */
function drawRoad(surface: FloorSurface): void {
  const { context, fill } = surface;
  const random = createTileRandom(surface, 61, 43, 19);
  fill(0, shadeColour(ASPHALT, random() * 0.08 - 0.04));

  for (let i = 0; i < PEBBLE_COUNT * 2; i++) {
    const [x, y] = pickPixel(surface, random, 0.05);
    context.fillStyle = shadeColour(ASPHALT, random() < 0.5 ? -0.16 : 0.14);
    context.fillRect(x, y, 1, 1);
  }

  if (random() < 0.4) {
    const [x, y] = pickPixel(surface, random, 0.32);
    const colour = NEON_GLINTS[Math.floor(random() * NEON_GLINTS.length)];
    fillEllipse(context, x, y, 6, 2, shadeColour(ASPHALT, -0.28));
    fillEllipse(context, x + 1, y, 4, 1, mixColours(ASPHALT, colour, 0.28));
    context.fillStyle = mixColours(ASPHALT, colour, 0.75);
    context.fillRect(x - 1, y, 3, 1);
    context.fillRect(x + 2, y + 1, 2, 1);
  }
}

/** Slabs of two sizes, some of them chipped. */
function drawPavement(surface: FloorSurface): void {
  const { context, fill, toScreen } = surface;
  const random = createTileRandom(surface, 23, 79, 31);
  const colour = shadeColour(PAVING, random() * 0.1 - 0.05);
  fill(0, colour);
  const seam = shadeColour(PAVING, -0.22);
  const light = shadeColour(PAVING, 0.16);
  drawLine(context, toScreen(0, 0), toScreen(1, 0), seam);
  drawLine(context, toScreen(0, 0), toScreen(0, 1), seam);
  const isSplit = random() < 0.6;

  if (isSplit) {
    drawLine(context, toScreen(0.5, 0), toScreen(0.5, 1), seam);
  } else {
    drawLine(context, toScreen(0, 0.5), toScreen(1, 0.5), seam);
  }

  for (let i = 0; i < 5; i++) {
    const [x, y] = pickPixel(surface, random, 0.1);
    context.fillStyle = random() < 0.5 ? light : seam;
    context.fillRect(x, y, 1 + Math.floor(random() * 2), 1);
  }
}

/** Metal plates with rivets in their corners. Some are made of brass, and some have a pattern against slipping. */
function drawPlates(surface: FloorSurface): void {
  const { context, fill, toScreen } = surface;
  const random = createTileRandom(surface, 47, 83, 11);
  const kind = random();
  const colour = shadeColour(kind < 0.05 ? BRASS_PLATE : PLATE, random() * 0.12 - 0.06);
  const light = shadeColour(colour, 0.24);
  const dark = shadeColour(colour, -0.28);
  fill(0, colour);
  drawLine(context, toScreen(0.06, 0.03), toScreen(0.97, 0.03), light);
  drawLine(context, toScreen(0.03, 0.06), toScreen(0.03, 0.97), light);
  drawLine(context, toScreen(0, 0), toScreen(1, 0), dark);
  drawLine(context, toScreen(0, 0), toScreen(0, 1), dark);

  for (const x of [0.16, 0.84]) {
    for (const y of [0.16, 0.84]) {
      const [left, top] = toScreen(x, y).map(Math.round);
      context.fillStyle = dark;
      context.fillRect(left, top + 1, 1, 1);
      context.fillStyle = light;
      context.fillRect(left, top, 1, 1);
    }
  }

  if (kind > 0.66) {
    for (const [x, y] of [
      [0.36, 0.36],
      [0.64, 0.36],
      [0.5, 0.5],
      [0.36, 0.64],
      [0.64, 0.64],
    ]) {
      const [left, top] = toScreen(x, y).map(Math.round);
      context.fillStyle = light;
      context.fillRect(left - 1, top, 2, 1);
    }
  } else if (random() < 0.25) {
    const [x, y] = pickPixel(surface, random, 0.3);
    fillEllipse(context, x, y, 4, 2, shadeColour(colour, -0.12));
  }
}

/** One wide stone that is worn smooth, with a rim along its sides and moss in a seam now and then. */
function drawQuay(surface: FloorSurface): void {
  const { context, fill, toScreen } = surface;
  const random = createTileRandom(surface, 71, 37, 53);
  const colour = shadeColour(QUAY, random() * 0.1 - 0.05);
  const seam = shadeColour(QUAY, -0.3);
  fill(0, colour);
  fill(0.14, shadeColour(colour, 0.07));
  drawLine(context, toScreen(0, 0), toScreen(1, 0), seam);
  drawLine(context, toScreen(0, 0), toScreen(0, 1), seam);

  for (let i = 0; i < 4; i++) {
    const [x, y] = pickPixel(surface, random, 0.12);
    context.fillStyle = shadeColour(colour, random() < 0.5 ? -0.14 : 0.16);
    context.fillRect(x, y, 1 + Math.floor(random() * 2), 1);
  }

  if (random() < 0.35) {
    const along = 0.15 + random() * 0.6;
    const [x, y] = (random() < 0.5 ? toScreen(along, 0.03) : toScreen(0.03, along)).map(Math.round);
    context.fillStyle = QUAY_MOSS;
    context.fillRect(x - 1, y, 3, 1);
    context.fillRect(x, y + 1, 2, 1);
  }
}

export const GROUNDS: Record<GroundKind, GroundStyle> = {
  grass: { colour: GRASS, edge: EARTH, draw: drawGrass },
  path: { colour: GRAVEL, edge: EARTH, steps: STONE_STEP, draw: drawGardenPath },
  plaza: { colour: SLAB, edge: shadeColour(STONE, -0.2), steps: SLAB, draw: drawPlaza },
  sand: { colour: SAND, edge: shadeColour(SAND, -0.25), draw: drawSand },
  water: { colour: WATER, edge: shadeColour(WATER, -0.2), draw: drawWater },
  sea: { colour: SEA, edge: shadeColour(SEA, -0.2), draw: drawSea },
  jetty: { colour: PLANK, edge: shadeColour(PLANK, -0.35), steps: PLANK, draw: drawJetty },
  road: { colour: ASPHALT, edge: shadeColour(ASPHALT, -0.3), steps: PAVING, draw: drawRoad },
  pavement: { colour: PAVING, edge: shadeColour(PAVING, -0.3), steps: PAVING, draw: drawPavement },
  plates: { colour: PLATE, edge: shadeColour(PLATE, -0.4), steps: PLATE, draw: drawPlates },
  quay: { colour: QUAY, edge: shadeColour(QUAY, 0.14), steps: QUAY, draw: drawQuay },
};
