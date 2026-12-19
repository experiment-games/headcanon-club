import { mixColours, shadeColour, withAlpha } from '../../drawing/colour';
import { fillEllipse } from '../../drawing/pixels';
import { SNOW } from '../../drawing/snow';
import { shadeWall, type WallSurface } from '../../drawing/walls';
import { createRandom } from '../../random';
import type { Sky } from '../../rendering/sky';
import type { Vector } from '../../types';
import type { WallDefinition, WallSurroundings } from '../definition';

/** Across in tiles from the left edge of the item, height in pixels above the floor. */
const GLASS = { left: 0.25, right: 2.25, bottom: 38, top: 66 };
const GLASS_WIDTH = GLASS.right - GLASS.left;
const GLASS_HEIGHT = GLASS.top - GLASS.bottom;

// Where the moon and sun are outside, in tiles along the right wall. Only a window in front of them shows them.
const MOON_DISTANCE = 2;
const SUN_DISTANCE = 9;

/** Windows hang at every half tile, so a whole number of buildings has to fit in that. */
const BUILDINGS_PER_TILE = 4;
const BUILDING_WIDTH = 1 / BUILDINGS_PER_TILE;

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

function drawStars(wall: WallSurface, darkness: number, now: number): void {
  const random = createRandom(31 + wall.start * 14 + (wall.side === 'left' ? 500 : 0));

  for (let i = 0; i < 8; i++) {
    const across = GLASS.left + 0.1 + random() * (GLASS_WIDTH - 0.2);
    const height = GLASS.bottom + 12 + random() * (GLASS_HEIGHT - 14);
    const twinkle = 0.5 + 0.5 * Math.sin(now * 2 + i * 1.7);
    drawPixel(wall, wall.toScreen(across, height), withAlpha('#fff8d6', (darkness - 0.5) * 2 * twinkle));
  }
}

function drawMoonOrSun(wall: WallSurface, isNight: boolean): void {
  const across = (isNight ? MOON_DISTANCE : SUN_DISTANCE) - wall.start;

  if (wall.side !== 'right' || across < GLASS.left || across > GLASS.right) {
    return;
  }

  const [x, y] = wall.toScreen(across, GLASS.top - 9);
  const radius = isNight ? 2 : 3;
  fillEllipse(wall.context, x, y, radius, radius, isNight ? '#f3f0d8' : '#fff1a8');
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
 * Draws the part of the city that is in front of the window. Every building has its own seed and a fixed place along
 * the wall, so it looks the same at any time and through any window.
 */
function drawCity(wall: WallSurface, { sky, darkness, hasSnow }: WallSurroundings): void {
  const colour = mixColours('#191638', sky.bottom, 0.2);
  const citySeed = wall.side === 'left' ? 1000 : 0;

  // From left to right on the screen, which is against the direction of a left wall.
  const wallLeft = wall.side === 'left' ? -wall.end : wall.start;
  const firstBuilding = Math.round((wallLeft + GLASS.left) * BUILDINGS_PER_TILE);

  for (let i = 0; i < GLASS_WIDTH * BUILDINGS_PER_TILE; i++) {
    const building = firstBuilding + i;
    const random = createRandom(citySeed + building);
    const height = 5 + Math.floor(random() * 13);
    const left = GLASS.left + BUILDING_WIDTH * i;
    const buildingColour = building % 2 ? colour : shadeColour(colour, -0.25);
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
  const middle = (GLASS.left + GLASS.right) / 2;
  const barBottom = GLASS.bottom + GLASS_HEIGHT * 0.6;
  wall.fill(middle - 0.05, middle + 0.05, GLASS.bottom, GLASS.top, colour);
  wall.fill(GLASS.left, GLASS.right, barBottom, barBottom + 2, colour);
}

/** Draws a window with the view outside, which depends on the time of day and on where the window is. */
function drawWindow(wall: WallSurface, surroundings: WallSurroundings): void {
  const { trim, sky, darkness, now } = surroundings;
  const isNight = darkness > 0.5;
  drawFrame(wall, trim);
  drawSky(wall, sky);

  if (isNight) {
    drawStars(wall, darkness, now);
  }

  drawMoonOrSun(wall, isNight);
  drawCity(wall, surroundings);
  drawCrossbars(wall, trim);
}

export default {
  name: 'Window',
  category: 'walls',
  searchWords: 'view outside',
  isOnWall: true,
  width: 0,
  depth: 2.5,
  bottom: GLASS.bottom - 5,
  top: GLASS.top + 3,
  glass: GLASS,
  draw: drawWindow,
} satisfies WallDefinition;
