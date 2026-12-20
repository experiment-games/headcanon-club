import { TILE_HALF_WIDTH } from '../../config';
import { mixColours, shadeColour, withAlpha } from '../../drawing/colour';
import { fillEllipse } from '../../drawing/pixels';
import { SNOW } from '../../drawing/snow';
import { shadeWall, type WallSurface } from '../../drawing/walls';
import { createRandom } from '../../random';
import { MOON_DISTANCE, type Sky, SUN_DISTANCE } from '../../rendering/sky';
import type { Vector } from '../../types';
import type { WallDefinition, WallSurroundings } from '../definition';

/** Across in tiles from the left edge of the item, height in pixels above the floor. */
const GLASS = { left: 0.25, right: 2.25, bottom: 38, top: 66 };
const GLASS_WIDTH = GLASS.right - GLASS.left;
const GLASS_HEIGHT = GLASS.top - GLASS.bottom;

/** Windows hang at every half tile, so a whole number of buildings has to fit in that. */
const BUILDINGS_PER_TILE = 4;
const BUILDING_WIDTH = 1 / BUILDINGS_PER_TILE;

/** From how dark it is there are stars and a moon instead of a sun. */
const NIGHT_DARKNESS = 0.5;

function isNight(darkness: number): boolean {
  return darkness > NIGHT_DARKNESS;
}

function drawFrame(wall: WallSurface, trim: string): void {
  const colour = shadeWall(wall.side, trim);
  wall.fill(GLASS.left - 0.1, GLASS.right + 0.1, GLASS.bottom - 3, GLASS.top + 3, colour);
  wall.fill(GLASS.left - 0.18, GLASS.right + 0.18, GLASS.bottom - 5, GLASS.bottom - 3, shadeColour(colour, -0.2));
}

function drawPixel({ context }: WallSurface, [x, y]: Vector, colour: string): void {
  context.fillStyle = colour;
  context.fillRect(Math.round(x), Math.round(y), 1, 1);
}

function drawSky(wall: WallSurface, sky: Sky): void {
  for (let i = 0; i < 4; i++) {
    const bottom = GLASS.bottom + (GLASS_HEIGHT * i) / 4;
    const top = GLASS.bottom + (GLASS_HEIGHT * (i + 1)) / 4;
    wall.fill(GLASS.left, GLASS.right, bottom, top, mixColours(sky.bottom, sky.top, i / 3));
  }
}

/** Where the bars in front of the glass are. */
const BARS = { middle: (GLASS.left + GLASS.right) / 2, halfWidth: 0.05, bottom: GLASS.bottom + GLASS_HEIGHT * 0.6 };
const BAR_HEIGHT = 2;

const MOON_RADIUS = 2;

/** Whether the moon, the city or a bar is in front of a pixel of the sky. */
function isSkyCovered(wall: WallSurface, [x, y]: Vector): boolean {
  const [left] = wall.toScreen(0, 0);
  const across = (x + 0.5 - left) / TILE_HALF_WIDTH;
  const height = wall.toScreen(across, 0)[1] - (y + 0.5);
  const moon = findMoonOrSun(wall, true);
  const building = Math.floor((across - GLASS.left) * BUILDINGS_PER_TILE);

  return (
    (moon !== null && Math.abs(x + 0.5 - moon[0]) < MOON_RADIUS && Math.abs(y - moon[1]) < MOON_RADIUS) ||
    Math.abs(across - BARS.middle) < BARS.halfWidth ||
    (height > BARS.bottom && height < BARS.bottom + BAR_HEIGHT) ||
    height < GLASS.bottom + getBuildingHeight(createBuildingRandom(wall, building))
  );
}

/** Draws the stars, which twinkle. Everything in front of them is there already. */
function drawStars(wall: WallSurface, { darkness, now }: WallSurroundings): void {
  if (!isNight(darkness)) {
    return;
  }

  const random = createRandom(31 + wall.start * 14 + (wall.side === 'left' ? 500 : 0));

  for (let i = 0; i < 8; i++) {
    const across = GLASS.left + 0.1 + random() * (GLASS_WIDTH - 0.2);
    const height = GLASS.bottom + 12 + random() * (GLASS_HEIGHT - 14);
    const place = wall.toScreen(across, height).map(Math.round) as Vector;

    if (!isSkyCovered(wall, place)) {
      const twinkle = 0.5 + 0.5 * Math.sin(now * 2 + i * 1.7);
      drawPixel(wall, place, withAlpha('#fff8d6', (darkness - NIGHT_DARKNESS) * 2 * twinkle));
    }
  }
}

/** The middle of the moon or the sun on the screen, or null for a window that shows another part of the sky. */
function findMoonOrSun(wall: WallSurface, isMoon: boolean): Vector | null {
  const across = (isMoon ? MOON_DISTANCE : SUN_DISTANCE) - wall.start;
  const isShown = wall.side === 'right' && across >= GLASS.left && across <= GLASS.right;

  return isShown ? wall.toScreen(across, GLASS.top - 9) : null;
}

function drawMoonOrSun(wall: WallSurface, isMoon: boolean): void {
  const place = findMoonOrSun(wall, isMoon);

  if (place) {
    const radius = isMoon ? MOON_RADIUS : 3;
    fillEllipse(wall.context, ...place, radius, radius, isMoon ? '#f3f0d8' : '#fff1a8');
  }
}

function drawBuildingLights(wall: WallSurface, random: () => number, left: number, height: number): void {
  for (let i = 0; i < 2; i++) {
    const lightAcross = left + 0.04 + random() * 0.15;
    const lightHeight = GLASS.bottom + 2 + random() * (height - 3);

    if (random() > 0.35) {
      drawPixel(wall, wall.toScreen(lightAcross, lightHeight), '#ffd778');
    }
  }
}

/**
 * The random numbers of a building, counted from the left edge of the glass. Every building has its own seed and a fixed
 * place along the wall, so it looks the same at any time and through any window.
 */
function createBuildingRandom(wall: WallSurface, index: number): () => number {
  const citySeed = wall.side === 'left' ? 1000 : 0;

  return createRandom(citySeed + getBuildingNumber(wall, index));
}

/** From left to right on the screen, which is against the direction of a left wall. */
function getBuildingNumber({ side, start, end }: WallSurface, index: number): number {
  return Math.round(((side === 'left' ? -end : start) + GLASS.left) * BUILDINGS_PER_TILE) + index;
}

/** Takes the first random number of a building. */
function getBuildingHeight(random: () => number): number {
  return 5 + Math.floor(random() * 13);
}

/** Draws the part of the city that is in front of the window. */
function drawCity(wall: WallSurface, { sky, darkness, hasSnow }: WallSurroundings): void {
  const colour = mixColours('#191638', sky.bottom, 0.2);

  for (let i = 0; i < GLASS_WIDTH * BUILDINGS_PER_TILE; i++) {
    const random = createBuildingRandom(wall, i);
    const height = getBuildingHeight(random);
    const left = GLASS.left + BUILDING_WIDTH * i;
    const buildingColour = getBuildingNumber(wall, i) % 2 ? colour : shadeColour(colour, -0.25);
    wall.fill(left, left + BUILDING_WIDTH, GLASS.bottom, GLASS.bottom + height, buildingColour);

    if (hasSnow) {
      const roof = GLASS.bottom + height;
      wall.fill(left, left + BUILDING_WIDTH, roof - 2, roof, mixColours(SNOW, colour, darkness * 0.6));
    }

    if (darkness > 0.3) {
      drawBuildingLights(wall, random, left, height);
    }
  }
}

function drawCrossbars(wall: WallSurface, trim: string): void {
  const colour = shadeWall(wall.side, trim);
  const { middle, halfWidth, bottom } = BARS;
  wall.fill(middle - halfWidth, middle + halfWidth, GLASS.bottom, GLASS.top, colour);
  wall.fill(GLASS.left, GLASS.right, bottom, bottom + BAR_HEIGHT, colour);
}

/** Draws a window with the view outside, which depends on the time of day and on where the window is. */
function drawWindow(wall: WallSurface, surroundings: WallSurroundings): void {
  const { trim, sky, darkness } = surroundings;
  drawFrame(wall, trim);
  drawSky(wall, sky);
  drawMoonOrSun(wall, isNight(darkness));
  drawCity(wall, surroundings);
  drawCrossbars(wall, trim);
}

export default {
  category: 'walls',
  isOnWall: true,
  width: 0,
  depth: 2.5,
  bottom: GLASS.bottom - 5,
  top: GLASS.top + 3,
  glass: GLASS,
  draw: drawWindow,
  drawMoving: drawStars,
} satisfies WallDefinition;
