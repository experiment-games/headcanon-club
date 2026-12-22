import type { GroundKind } from '../types';
import { mixColours, shadeColour } from './colour';
import type { FloorSurface } from './floors';
import { createTileRandom, type GroundStyle, GROUNDS, pickPixel, STONES } from './ground';
import { drawLine, fillEllipse } from './pixels';
import { SNOW } from './snow';

const TRODDEN_SNOW = mixColours(SNOW, GROUNDS.path.colour, 0.5);
const SNOWY_STEP = mixColours(SNOW, '#c2bcd3', 0.6);
const SNOWY_SLAB = mixColours(SNOW, GROUNDS.plaza.colour, 0.55);
const SNOWY_SAND = mixColours(SNOW, GROUNDS.sand.colour, 0.25);
const SNOWY_PLANK = mixColours(SNOW, GROUNDS.jetty.colour, 0.6);
const SNOWY_ROAD = mixColours(SNOW, GROUNDS.road.colour, 0.62);
const SNOWY_PAVEMENT = mixColours(SNOW, GROUNDS.pavement.colour, 0.42);
const SNOWY_PLATES = mixColours(SNOW, GROUNDS.plates.colour, 0.5);
const ICE = '#a9d3e8';

const SPECK_COUNT = 6;

/** Scatters small heaps and hollows over a tile. */
function drawSpecks(surface: FloorSurface, random: () => number, colour: string): void {
  const { context } = surface;

  for (let i = 0; i < SPECK_COUNT; i++) {
    const [x, y] = pickPixel(surface, random, 0.12);
    context.fillStyle = shadeColour(colour, random() < 0.5 ? -0.1 : 0.5);
    context.fillRect(x - 1, y, 2 + Math.floor(random() * 2), 1);
  }
}

/** Lays small patches of fresh snow on a tile. */
function drawPatches(surface: FloorSurface, random: () => number, count: number): void {
  for (let i = 0; i < count; i++) {
    const [x, y] = pickPixel(surface, random, 0.28);
    fillEllipse(surface.context, x, y, 3 + Math.floor(random() * 3), 1, SNOW);
  }
}

function drawSnowyGrass(surface: FloorSurface): void {
  const { context, fill } = surface;
  const random = createTileRandom(surface, 31, 97, 5);
  fill(0, SNOW);
  drawSpecks(surface, random, SNOW);

  // A few blades stick out.
  if (random() < 0.3) {
    const [x, y] = pickPixel(surface, random, 0.25);
    context.fillStyle = shadeColour(GROUNDS.grass.colour, -0.15);
    context.fillRect(x - 2, y - 1, 1, 2);
    context.fillRect(x, y - 2, 1, 3);
    context.fillRect(x + 2, y - 1, 1, 2);
  }
}

function drawSnowyPath(surface: FloorSurface): void {
  const { context, fill, toScreen } = surface;
  const random = createTileRandom(surface, 53, 17, 9);
  fill(0, TRODDEN_SNOW);
  drawSpecks(surface, random, TRODDEN_SNOW);

  for (const { x, y, radiusX, radiusY } of STONES) {
    const [screenX, screenY] = toScreen(x, y).map(Math.round);
    fillEllipse(context, screenX, screenY + 1, radiusX, radiusY, shadeColour(TRODDEN_SNOW, -0.2));
    fillEllipse(context, screenX, screenY, radiusX, radiusY, random() < 0.6 ? SNOW : shadeColour(TRODDEN_SNOW, 0.2));
  }
}

function drawSnowyPlaza(surface: FloorSurface): void {
  const { context, fill, toScreen } = surface;
  const random = createTileRandom(surface, 41, 67, 3);
  fill(0, shadeColour(SNOWY_SLAB, random() * 0.12 - 0.06));
  const line = shadeColour(SNOWY_SLAB, -0.14);
  drawLine(context, toScreen(0, 0), toScreen(1, 0), line);
  drawLine(context, toScreen(0, 0), toScreen(0, 1), line);
  drawPatches(surface, random, Math.floor(random() * 3));
}

function drawSnowySand(surface: FloorSurface): void {
  surface.fill(0, SNOWY_SAND);
  drawSpecks(surface, createTileRandom(surface, 29, 71, 13), SNOWY_SAND);
}

function drawIce(surface: FloorSurface): void {
  const { context, fill } = surface;
  const random = createTileRandom(surface, 37, 59, 21);
  fill(0, ICE);

  // Scratches that catch the light, in the direction of the screen
  for (let i = 0; i < 2; i++) {
    const [x, y] = pickPixel(surface, random, 0.3);
    const length = 2 + Math.floor(random() * 3);
    drawLine(context, [x - length, y + 1], [x + length, y - 1], shadeColour(ICE, random() < 0.6 ? 0.45 : -0.1));
  }

  if (random() < 0.35) {
    drawPatches(surface, random, 1);
  }
}

function drawSnowyJetty(surface: FloorSurface): void {
  const { context, fill, toScreen } = surface;
  fill(0, SNOWY_PLANK);

  for (let i = 0; i < 4; i++) {
    drawLine(context, toScreen(i / 4, 0), toScreen(i / 4, 1), shadeColour(SNOWY_PLANK, -0.25));
  }

  drawPatches(surface, createTileRandom(surface, 43, 61, 17), 2);
}

function drawSnowyRoad(surface: FloorSurface): void {
  surface.fill(0, SNOWY_ROAD);
  drawSpecks(surface, createTileRandom(surface, 61, 43, 19), SNOWY_ROAD);
}

function drawSnowyPavement(surface: FloorSurface): void {
  const { context, fill, toScreen } = surface;
  const random = createTileRandom(surface, 23, 79, 31);
  fill(0, SNOWY_PAVEMENT);
  const line = shadeColour(SNOWY_PAVEMENT, -0.14);
  drawLine(context, toScreen(0, 0), toScreen(1, 0), line);
  drawLine(context, toScreen(0, 0), toScreen(0, 1), line);
  drawPatches(surface, random, 1 + Math.floor(random() * 2));
}

function drawSnowyPlates(surface: FloorSurface): void {
  const { context, fill, toScreen } = surface;
  fill(0, SNOWY_PLATES);
  const line = shadeColour(SNOWY_PLATES, -0.18);
  drawLine(context, toScreen(0, 0), toScreen(1, 0), line);
  drawLine(context, toScreen(0, 0), toScreen(0, 1), line);
  drawPatches(surface, createTileRandom(surface, 47, 83, 11), 2);
}

/** What the ground looks like in winter. Paths and squares stay easy to tell apart from what is next to them. */
const SNOWY_GROUNDS: Record<GroundKind, GroundStyle> = {
  grass: { colour: SNOW, edge: GROUNDS.grass.edge, draw: drawSnowyGrass },
  path: { colour: TRODDEN_SNOW, edge: GROUNDS.path.edge, steps: SNOWY_STEP, draw: drawSnowyPath },
  plaza: { colour: SNOWY_SLAB, edge: GROUNDS.plaza.edge, steps: SNOWY_SLAB, draw: drawSnowyPlaza },
  sand: { colour: SNOWY_SAND, edge: GROUNDS.sand.edge, draw: drawSnowySand },
  water: { colour: ICE, edge: shadeColour(ICE, -0.2), draw: drawIce },
  sea: GROUNDS.sea,
  // It never snows under the streets.
  quay: GROUNDS.quay,
  jetty: { colour: SNOWY_PLANK, edge: GROUNDS.jetty.edge, steps: SNOWY_PLANK, draw: drawSnowyJetty },
  road: { colour: SNOWY_ROAD, edge: GROUNDS.road.edge, steps: SNOWY_PAVEMENT, draw: drawSnowyRoad },
  pavement: { colour: SNOWY_PAVEMENT, edge: GROUNDS.pavement.edge, steps: SNOWY_PAVEMENT, draw: drawSnowyPavement },
  plates: { colour: SNOWY_PLATES, edge: GROUNDS.plates.edge, steps: SNOWY_PLATES, draw: drawSnowyPlates },
};

export function getGroundStyles(hasSnow: boolean): Record<GroundKind, GroundStyle> {
  return hasSnow ? SNOWY_GROUNDS : GROUNDS;
}
