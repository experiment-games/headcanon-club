import type { Context2D, Vector, WildGround } from '../types';
import { mixColours, shadeColour } from './colour';
import type { FloorSurface } from './floors';
import { drawLine, fillEllipse } from './pixels';
import { createTileRandom, type GroundStyle, GROUNDS, pickPixel } from './ground';
import { SNOW } from './snow';
import { getGroundStyles } from './snowyGround';

// The ground around a place outside, where nobody mows or sweeps.

const MEADOW = '#62a04a';
const WOODS = '#478a51';
const LANE = shadeColour(GROUNDS.path.colour, -0.08);
const EARTH = GROUNDS.grass.edge;
const MEADOW_FLOWERS = ['#fffdf6', '#ffd84a', '#f7a8c4', '#b9a2f2'];
const TOADSTOOL = '#e2574c';
const DRY_GRASS = '#b59b62';

const SNOWY_WOODS = mixColours(SNOW, '#9fb4dc', 0.3);
const SNOWY_LANE = getGroundStyles(true).path.colour;

const CITY = '#1f1c40';
const ROAD = '#3b3564';

/** The lamps and cars of the streets far below. */
const CITY_LIGHTS = ['#ffd98a', '#ffd98a', '#ff8a7a', '#fffdf6', '#5ef2ff'];

/** The water in the storm drains under the night city, which is dark and still. Lights and gloop shine in it. */
const CANAL = '#1c3a50';
const CANAL_GLINTS = ['#ff6fae', '#5ef2ff', '#b58cff'];
const GLOOP = '#7df0b8';

const BLADE_COUNT = 14;
const SPECK_COUNT = 8;

/** Draws a few blades that grow from one spot. */
function drawTuft(context: Context2D, [x, y]: Vector, colour: string, tip: string): void {
  context.fillStyle = colour;
  context.fillRect(x - 2, y - 2, 1, 3);
  context.fillRect(x, y - 4, 1, 5);
  context.fillRect(x + 2, y - 3, 1, 4);
  context.fillStyle = tip;
  context.fillRect(x, y - 4, 1, 1);
  context.fillRect(x + 2, y - 3, 1, 1);
}

function drawFlower(context: Context2D, [x, y]: Vector, colour: string): void {
  context.fillStyle = colour;
  context.fillRect(x - 1, y, 3, 1);
  context.fillRect(x, y - 1, 1, 3);
}

function drawSpecks(surface: FloorSurface, random: () => number, darker: string, lighter: string): void {
  for (let i = 0; i < SPECK_COUNT; i++) {
    const [x, y] = pickPixel(surface, random, 0.1);
    surface.context.fillStyle = random() < 0.5 ? darker : lighter;
    surface.context.fillRect(x, y, 1 + Math.floor(random() * 2), 1);
  }
}

function drawMeadow(surface: FloorSurface): void {
  const { context, fill } = surface;
  const random = createTileRandom(surface, 43, 89, 7);
  fill(0, MEADOW);

  for (let i = 0; i < BLADE_COUNT; i++) {
    const [x, y] = pickPixel(surface, random, 0.08);
    context.fillStyle = shadeColour(MEADOW, random() < 0.6 ? -0.2 : 0.18);
    context.fillRect(x, y - 2, 1, 3);
  }

  const tuftCount = 1 + Math.floor(random() * 3);

  for (let i = 0; i < tuftCount; i++) {
    drawTuft(context, pickPixel(surface, random, 0.2), shadeColour(MEADOW, -0.26), shadeColour(MEADOW, 0.25));
  }

  const flowerCount = Math.floor(random() * 3);

  for (let i = 0; i < flowerCount; i++) {
    const colour = MEADOW_FLOWERS[Math.floor(random() * MEADOW_FLOWERS.length)];
    drawFlower(context, pickPixel(surface, random, 0.2), colour);
  }
}

function drawToadstool(context: Context2D, [x, y]: Vector): void {
  context.fillStyle = '#fffdf6';
  context.fillRect(x, y - 1, 1, 2);
  context.fillStyle = TOADSTOOL;
  context.fillRect(x - 1, y - 2, 3, 1);
  context.fillRect(x, y - 3, 1, 1);
}

function drawWoods(surface: FloorSurface): void {
  const { context, fill } = surface;
  const random = createTileRandom(surface, 47, 83, 11);
  fill(0, shadeColour(WOODS, random() * 0.1 - 0.05));
  drawSpecks(surface, random, shadeColour(WOODS, -0.22), shadeColour(WOODS, 0.14));

  if (random() < 0.5) {
    drawTuft(context, pickPixel(surface, random, 0.25), shadeColour(WOODS, -0.3), shadeColour(WOODS, 0.1));
  }

  if (random() < 0.12) {
    drawToadstool(context, pickPixel(surface, random, 0.3));
  }
}

function drawLane(surface: FloorSurface): void {
  const { context, fill } = surface;
  const random = createTileRandom(surface, 59, 23, 15);
  fill(0, LANE);
  drawSpecks(surface, random, shadeColour(LANE, -0.16), shadeColour(LANE, 0.22));
  drawSpecks(surface, random, shadeColour(LANE, -0.3), shadeColour(LANE, 0.1));

  if (random() < 0.3) {
    drawTuft(context, pickPixel(surface, random, 0.2), shadeColour(MEADOW, -0.2), MEADOW);
  }
}

function drawSnowyMeadow(surface: FloorSurface): void {
  const { context, fill } = surface;
  const random = createTileRandom(surface, 43, 89, 7);
  fill(0, SNOW);
  drawSpecks(surface, random, shadeColour(SNOW, -0.1), shadeColour(SNOW, 0.5));

  if (random() < 0.6) {
    drawTuft(context, pickPixel(surface, random, 0.2), DRY_GRASS, shadeColour(DRY_GRASS, 0.3));
  }
}

function drawSnowyWoods(surface: FloorSurface): void {
  const random = createTileRandom(surface, 47, 83, 11);
  surface.fill(0, shadeColour(SNOWY_WOODS, random() * 0.06 - 0.03));
  drawSpecks(surface, random, shadeColour(SNOWY_WOODS, -0.12), SNOW);

  if (random() < 0.25) {
    drawTuft(surface.context, pickPixel(surface, random, 0.25), DRY_GRASS, shadeColour(DRY_GRASS, 0.3));
  }
}

function drawSnowyLane(surface: FloorSurface): void {
  const random = createTileRandom(surface, 59, 23, 15);
  surface.fill(0, SNOWY_LANE);
  drawSpecks(surface, random, shadeColour(SNOWY_LANE, -0.14), SNOW);
  drawSpecks(surface, random, shadeColour(SNOWY_LANE, -0.22), shadeColour(SNOWY_LANE, 0.2));
}

/** The city from far above: two thin roads with lights on them, and dark roofs in between. */
function drawCity(surface: FloorSurface): void {
  const { context, fill, toScreen } = surface;
  const random = createTileRandom(surface, 67, 31, 41);
  fill(0, shadeColour(CITY, random() * 0.12 - 0.06));
  drawLine(context, toScreen(0, 0), toScreen(1, 0), ROAD);
  drawLine(context, toScreen(0, 0), toScreen(0, 1), ROAD);

  for (let i = 0; i < 5; i++) {
    const along = random();
    const [x, y] = (i % 2 ? toScreen(along, 0) : toScreen(0, along)).map(Math.round);
    context.fillStyle = CITY_LIGHTS[Math.floor(random() * CITY_LIGHTS.length)];
    context.fillRect(x, y, 1, 1);
  }
}

/** Dark water with long ripples. Now and then a light of the city shines in it, or a bit of gloop drifts by. */
function drawCanal(surface: FloorSurface): void {
  const { context, fill } = surface;
  const random = createTileRandom(surface, 41, 67, 23);
  fill(0, CANAL);

  for (let i = 0; i < 3; i++) {
    const [x, y] = pickPixel(surface, random, 0.2);
    context.fillStyle = shadeColour(CANAL, random() < 0.6 ? 0.2 : -0.25);
    context.fillRect(x - 3, y, 4 + Math.floor(random() * 5), 1);
  }

  const chance = random();

  if (chance < 0.14) {
    const [x, y] = pickPixel(surface, random, 0.3);
    const glint = CANAL_GLINTS[Math.floor(random() * CANAL_GLINTS.length)];
    context.fillStyle = mixColours(CANAL, glint, 0.3);
    context.fillRect(x - 2, y + 1, 5, 1);
    context.fillStyle = mixColours(CANAL, glint, 0.65);
    context.fillRect(x - 1, y, 3, 1);
  } else if (chance < 0.24) {
    const [x, y] = pickPixel(surface, random, 0.3);
    fillEllipse(context, x, y, 3, 1, mixColours(CANAL, GLOOP, 0.35));
    context.fillStyle = mixColours(CANAL, GLOOP, 0.8);
    context.fillRect(x - 1, y, 2, 1);
    context.fillRect(x + 3, y + 1, 1, 1);
  }
}

const CANAL_STYLE: GroundStyle = { colour: CANAL, edge: shadeColour(CANAL, -0.3), draw: drawCanal };

const WILD_GROUNDS: Record<WildGround, GroundStyle> = {
  meadow: { colour: MEADOW, edge: EARTH, draw: drawMeadow },
  woods: { colour: WOODS, edge: EARTH, draw: drawWoods },
  lane: { colour: LANE, edge: EARTH, draw: drawLane },
  sand: GROUNDS.sand,
  water: GROUNDS.water,
  sea: GROUNDS.sea,
  city: { colour: CITY, edge: CITY, draw: drawCity },
  canal: CANAL_STYLE,
};

const SNOWY_WILD_GROUNDS: Record<WildGround, GroundStyle> = {
  meadow: { colour: SNOW, edge: EARTH, draw: drawSnowyMeadow },
  woods: { colour: SNOWY_WOODS, edge: EARTH, draw: drawSnowyWoods },
  lane: { colour: SNOWY_LANE, edge: EARTH, draw: drawSnowyLane },
  sand: getGroundStyles(true).sand,
  water: getGroundStyles(true).water,
  sea: getGroundStyles(true).sea,
  city: { colour: CITY, edge: CITY, draw: drawCity },
  canal: CANAL_STYLE,
};

export function getWildGroundStyles(hasSnow: boolean): Record<WildGround, GroundStyle> {
  return hasSnow ? SNOWY_WILD_GROUNDS : WILD_GROUNDS;
}
