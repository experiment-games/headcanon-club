import { mixColours, shadeColour, withAlpha } from '../../drawing/colour';
import { fillEllipse } from '../../drawing/pixels';
import { SNOW } from '../../drawing/snow';
import { getGroundStyles } from '../../drawing/snowyGround';
import { createRandom } from '../../random';
import { createShades, fill, fillGradient, isDithered } from '../../drawing/paint';
import type { Context2D, Point } from '../../types';
import { WATER } from './lake';
import { AIR_HEIGHT, createLakeLayer, dim, getWaterColour, getWaterShades, HORIZON, type Setting } from './paint';

// Everything behind and below the game that stands still: the sky, the other side of the lake, the water and its bed.

const SKY_HEIGHT = AIR_HEIGHT + HORIZON;

const SUNRISE = 6;
const SUNSET = 20;

const ROCK = '#8d93ad';
const FOREST = '#2f7350';
const NEAR_FOREST = '#285f48';
const WALL = '#f1e3c8';
const LIT_WINDOW = '#ffdc7a';
const BED = '#d8bd86';
const MOSS = '#4c8f58';
const BARK = '#7a5638';

const random = createRandom(23);

const STARS = Array.from({ length: 46 }, () => ({
  x: Math.floor(random() * WATER.width),
  y: -AIR_HEIGHT + Math.floor(random() * (SKY_HEIGHT - 12)),
  isBright: random() < 0.3,
}));

const COTTAGES = [
  { x: 186, width: 17, roof: '#d9604c' },
  { x: 209, width: 13, roof: '#3f8f96' },
];

const ROCKS = [
  { x: 33, radiusX: 13, radiusY: 8 },
  { x: 49, radiusX: 7, radiusY: 5 },
  { x: 104, radiusX: 6, radiusY: 4 },
  { x: 170, radiusX: 5, radiusY: 3 },
  { x: 236, radiusX: 15, radiusY: 10 },
  { x: 251, radiusX: 9, radiusY: 7 },
];

/** How high the bed of the lake is above the bottom of the picture. It is lowest below the line. */
export function getBedHeight(x: number): number {
  const slope = ((x - WATER.width / 2) / WATER.width) ** 2 * 34;

  return Math.round(9 + slope + Math.sin(x * 0.07 + 1) * 1.6 + Math.sin(x * 0.19) * 0.8);
}

/** Where the sun or the moon is. Each goes from the left to the right in its part of the day. */
function getOrbPosition({ hour }: Setting): Point & { isSun: boolean } {
  const isSun = hour >= SUNRISE && hour < SUNSET;
  const length = isSun ? SUNSET - SUNRISE : 24 - SUNSET + SUNRISE;
  const progress = ((hour - (isSun ? SUNRISE : SUNSET) + 24) % 24) / length;

  return { x: Math.round(24 + progress * 216), y: Math.round(-20 - Math.sin(progress * Math.PI) * 33), isSun };
}

function drawOrb(context: Context2D, setting: Setting): void {
  const { x, y, isSun } = getOrbPosition(setting);
  const colour = isSun ? '#fff1b5' : '#eef0ff';

  for (const radius of [22, 16, 11]) {
    fillEllipse(context, x, y, radius, radius, withAlpha(colour, 0.12));
  }

  fillEllipse(context, x, y, 6, 6, colour);

  if (isSun) {
    fillEllipse(context, x - 1, y - 1, 4, 4, '#fffdf0');
  } else {
    fillEllipse(context, x + 2, y - 2, 2, 1, '#cdd2ee');
    fillEllipse(context, x - 2, y + 2, 2, 2, '#cdd2ee');
  }
}

function drawSky(context: Context2D, setting: Setting): void {
  const { sky, darkness } = setting;
  const area = { left: 0, top: -AIR_HEIGHT, width: WATER.width, height: SKY_HEIGHT };
  fillGradient(context, area, createShades([sky.top, sky.bottom], 9));

  if (darkness > 0.4) {
    for (const { x, y, isBright } of STARS) {
      fill(context, x, y, 1, 1, withAlpha('#ffffff', (isBright ? 0.95 : 0.45) * darkness));
    }
  }

  drawOrb(context, setting);
}

function getMountainHeight(x: number): number {
  const peaks = Math.abs(((x * 0.021 + 0.35) % 1) - 0.5) * 34;
  const ridges = Math.abs(((x * 0.083) % 1) - 0.5) * 9;

  return 7 + peaks + ridges + Math.sin(x * 0.5) * 0.8;
}

/** Mountains with a light and a dark side, and snow on their tops. Far away, everything has some colour of the sky. */
function drawMountains(context: Context2D, setting: Setting): void {
  const { sky, hasSnow } = setting;
  const light = mixColours(dim(ROCK, setting), sky.bottom, 0.45);
  const dark = mixColours(dim(shadeColour(ROCK, -0.28), setting), sky.bottom, 0.4);
  const snowLine = hasSnow ? 10 : 19;

  for (let x = 0; x < WATER.width; x++) {
    const height = Math.round(getMountainHeight(x));
    const isLight = getMountainHeight(x + 2) > getMountainHeight(x - 1);
    const snowHeight = Math.max(0, Math.min(height, height - snowLine + Math.round(Math.sin(x * 1.3) * 2)));
    const snow = mixColours(dim(isLight ? '#ffffff' : '#c3d0ea', setting), sky.bottom, 0.22);
    fill(context, x, HORIZON - height, 1, height, isLight ? light : dark);
    fill(context, x, HORIZON - height, 1, snowHeight, snow);
  }
}

/** A pine in tiers, with light from the left. */
function drawPine(context: Context2D, x: number, height: number, colour: string, snow: string | null): void {
  const light = shadeColour(colour, 0.14);

  for (let i = 0; i < height; i++) {
    const halfWidth = Math.floor(i * 0.2 + (i % 4) * 0.6);
    const y = HORIZON - height + i;
    fill(context, x - halfWidth, y, halfWidth * 2 + 1, 1, colour);
    fill(context, x - halfWidth, y, Math.max(1, halfWidth), 1, light);

    // Snow lies on the top of every tier.
    if (snow && (i < 2 || i % 4 === 3)) {
      fill(context, x - halfWidth, y, Math.max(1, halfWidth + 1), 1, snow);
    }
  }
}

function drawForest(context: Context2D, setting: Setting): void {
  const { sky, hasSnow } = setting;
  const treeRandom = createRandom(5);

  for (const { colour, haze, spacing, lowest } of [
    { colour: FOREST, haze: 0.34, spacing: 5, lowest: 9 },
    { colour: NEAR_FOREST, haze: 0.14, spacing: 8, lowest: 6 },
  ]) {
    const leaves = mixColours(dim(colour, setting), sky.bottom, haze);
    const snow = hasSnow ? mixColours(dim(SNOW, setting), sky.bottom, haze) : null;

    for (let x = 0; x < WATER.width + spacing; x += spacing) {
      drawPine(context, x + Math.floor(treeRandom() * 3), lowest + Math.floor(treeRandom() * 7), leaves, snow);
    }
  }
}

/** The small houses on the other side. Their windows are lit in the evening. */
function drawCottages(context: Context2D, setting: Setting): void {
  const { hasSnow, darkness } = setting;

  for (const { x, width, roof } of COTTAGES) {
    const roofColour = dim(hasSnow ? SNOW : roof, setting);
    fill(context, x, HORIZON - 7, width, 7, dim(WALL, setting));
    fill(context, x + width - 4, HORIZON - 7, 4, 7, dim(shadeColour(WALL, -0.2), setting));
    fill(context, x + width - 6, HORIZON - 15, 3, 6, dim('#8a5a4a', setting));

    for (let i = 0; i < 5; i++) {
      fill(context, x - 2 + i, HORIZON - 8 - i, width + 4 - i * 2, 1, shadeColour(roofColour, i * 0.05 - 0.1));
    }

    fill(context, x - 2, HORIZON - 7, width + 4, 1, dim(shadeColour(roof, -0.35), setting));

    for (const left of [x + 2, x + width - 8]) {
      fill(context, left, HORIZON - 5, 3, 3, darkness > 0.35 ? LIT_WINDOW : dim('#7fb2cc', setting));
    }
  }
}

/** The surface of the lake, seen a bit from above, up to where the picture cuts through the water. */
function drawSurface(context: Context2D, setting: Setting): void {
  const { sky, hasSnow, darkness } = setting;
  const area = { left: 0, top: HORIZON, width: WATER.width, height: -HORIZON };

  if (hasSnow) {
    const ice = getGroundStyles(true).water.colour;
    const far = mixColours(dim(ice, setting), sky.bottom, 0.35);
    fillGradient(context, area, createShades([far, dim(mixColours(ice, SNOW, 0.45), setting)], 6));

    return;
  }

  const water = getWaterColour(setting, 0);
  fillGradient(context, area, createShades([mixColours(water, sky.bottom, 0.55), water], 6));

  // What is on the shore reflects in the water.
  const reflection = withAlpha(dim(NEAR_FOREST, setting), 0.42);

  for (let x = 0; x < WATER.width; x++) {
    fill(context, x, HORIZON, 1, 3 + Math.round(Math.sin(x * 0.4) + Math.sin(x * 0.9)), reflection);
  }

  if (darkness > 0.35) {
    for (const { x, width } of COTTAGES) {
      for (const left of [x + 2, x + width - 8]) {
        fill(context, left, HORIZON + 1, 3, 1, withAlpha(LIT_WINDOW, 0.8));
        fill(context, left + 1, HORIZON + 3, 2, 1, withAlpha(LIT_WINDOW, 0.6));
        fill(context, left, HORIZON + 5, 2, 1, withAlpha(LIT_WINDOW, 0.4));
      }
    }
  }
}

/** Hills and plants further away in the water, which are hardly there. */
function drawFarBed(context: Context2D, setting: Setting): void {
  for (const { height, wave, shade, shift } of [
    { height: 36, wave: 9, shade: -0.07, shift: 0 },
    { height: 25, wave: 7, shade: -0.16, shift: 40 },
  ]) {
    for (let x = 0; x < WATER.width; x++) {
      const top =
        height + Math.sin((x + shift) * 0.035) * wave + Math.sin(x * 0.11 + shift) * 2 + ((x + shift) % 23 < 2 ? 9 : 0);

      for (let y = WATER.depth - Math.round(top); y < WATER.depth; y += 8) {
        fill(context, x, y, 1, 8, shadeColour(getWaterColour(setting, y), shade));
      }
    }
  }
}

function drawRock(
  context: Context2D,
  { x, radiusX, radiusY }: (typeof ROCKS)[number],
  colour: string,
  moss: string,
): void {
  const y = WATER.depth - getBedHeight(x) - Math.floor(radiusY / 3);
  fillEllipse(context, x + 1, y + 2, radiusX + 2, radiusY, shadeColour(colour, -0.5));
  fillEllipse(context, x, y, radiusX, radiusY, shadeColour(colour, -0.3));
  fillEllipse(context, x - 1, y - 1, radiusX - 2, radiusY - 1, colour);
  fillEllipse(context, x - Math.ceil(radiusX / 4), y - Math.ceil(radiusY / 3), radiusX / 2, radiusY / 3, moss);
  fill(context, x - radiusX / 2, y - radiusY / 2 - 1, Math.ceil(radiusX / 3), 1, shadeColour(moss, 0.25));
  fill(context, x + radiusX / 3, y, 2, 1, shadeColour(colour, -0.35));
  fill(context, x + radiusX / 3 + 1, y + 1, 1, 2, shadeColour(colour, -0.35));
}

/** A hollow tree trunk that sank a long time ago. */
function drawTrunk(context: Context2D, setting: Setting): void {
  const colour = mixColours(BARK, getWaterColour(setting, WATER.depth), 0.3);
  const left = 186;
  const top = WATER.depth - getBedHeight(left + 16) - 7;

  for (let i = 0; i < 34; i++) {
    const y = top + Math.round(i * 0.06);
    fill(context, left + i, y, 1, 10, shadeColour(colour, -0.15));
    fill(context, left + i, y, 1, 3, shadeColour(colour, i % 7 < 4 ? 0.14 : 0.06));
    fill(context, left + i, y + 4 + (i % 9 < 4 ? 0 : 1), 1, 1, shadeColour(colour, -0.36));
    fill(context, left + i, y + 8, 1, 2, shadeColour(colour, -0.42));
  }

  fillEllipse(context, left, top + 4, 4, 5, shadeColour(colour, 0.25));
  fillEllipse(context, left, top + 4, 3, 3, shadeColour(colour, -0.6));
  fill(context, left + 12, top - 1, 9, 1, mixColours(MOSS, colour, 0.3));
  fill(context, left + 14, top - 2, 4, 1, MOSS);
  fill(context, left + 24, top - 4, 2, 5, shadeColour(colour, -0.1));
}

function drawBed(context: Context2D, setting: Setting): void {
  const deepWater = getWaterColour(setting, WATER.depth);
  const sand = mixColours(BED, deepWater, setting.hasSnow ? 0.52 : 0.4);
  const bedRandom = createRandom(31);
  const rock = mixColours(ROCK, deepWater, 0.42);
  const moss = mixColours(MOSS, deepWater, 0.3);
  ROCKS.filter((_rock, i) => i % 2 === 0).forEach((shape) => drawRock(context, shape, rock, moss));

  for (let x = 0; x < WATER.width; x++) {
    const height = getBedHeight(x);

    for (let i = 0; i < height; i++) {
      const y = WATER.depth - height + i;
      const isDark = isDithered(x, y, (i - 2) / 13);
      fill(context, x, y, 1, 1, isDark ? shadeColour(sand, -0.3) : sand);
    }

    fill(context, x, WATER.depth - height, 1, 1, shadeColour(sand, 0.25));
  }

  // Pebbles and shells
  for (let i = 0; i < 46; i++) {
    const x = Math.floor(bedRandom() * WATER.width);
    const y = WATER.depth - Math.ceil(bedRandom() * (getBedHeight(x) - 2));
    const colour = shadeColour(sand, bedRandom() < 0.4 ? 0.4 : -0.42);
    fill(context, x, y, 2, 1, colour);
    fill(context, x, y - 1, 1, 1, shadeColour(colour, 0.2));
  }

  ROCKS.filter((_rock, i) => i % 2 === 1).forEach((shape) => drawRock(context, shape, rock, moss));
  drawTrunk(context, setting);
}

export const drawLandscape = createLakeLayer((context, setting) => {
  drawSky(context, setting);
  drawMountains(context, setting);
  drawForest(context, setting);
  drawCottages(context, setting);
  drawSurface(context, setting);
  fillGradient(context, { left: 0, top: 0, width: WATER.width, height: WATER.depth }, getWaterShades(setting));
  drawFarBed(context, setting);
  drawBed(context, setting);
});

/** Light of the sun or the moon on the water, in a column of dashes that come and go. */
export function drawGlitter(context: Context2D, setting: Setting): void {
  const { x, isSun } = getOrbPosition(setting);

  for (let y = HORIZON + 1; y < -1; y += 2) {
    const width = 3 + (y - HORIZON) * 0.9;

    for (let i = 0; i < 3; i++) {
      const wave = Math.sin(setting.now * 2.2 + y * 1.7 + i * 2.1);

      if (wave > -0.2) {
        const left = x + (i - 1) * width + wave * 2;
        fill(context, left, y, Math.ceil(width * 0.6), 1, withAlpha(isSun ? '#fff6cf' : '#dfe6ff', 0.35 + wave * 0.35));
      }
    }
  }
}
