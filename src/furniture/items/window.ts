import { mixColours, shadeColour, withAlpha } from '../../drawing/colour';
import { fillEllipse } from '../../drawing/pixels';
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

function drawStars(wall: WallSurface, random: () => number, darkness: number, now: number): void {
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

function drawCity(wall: WallSurface, random: () => number, sky: Sky, darkness: number): void {
  const buildingCount = Math.round(GLASS_WIDTH * 5);
  const buildingWidth = GLASS_WIDTH / buildingCount;
  const colour = mixColours('#191638', sky.bottom, 0.2);

  for (let i = 0; i < buildingCount; i++) {
    const height = 5 + Math.floor(random() * 13);
    const left = GLASS.left + buildingWidth * i;
    const right = GLASS.left + buildingWidth * (i + 1);
    wall.fill(left, right, GLASS.bottom, GLASS.bottom + height, i % 2 ? colour : shadeColour(colour, -0.25));

    if (darkness > 0.3) {
      for (let j = 0; j < 2; j++) {
        const lightAcross = left + 0.04 + random() * 0.1;
        const lightHeight = GLASS.bottom + 2 + random() * (height - 3);

        if (random() > 0.35) {
          drawPixel(wall, wall.toScreen(lightAcross, lightHeight), '#ffd778');
        }
      }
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
function drawWindow(wall: WallSurface, { trim, sky, darkness, now }: WallSurroundings): void {
  const random = createRandom(31 + wall.start * 14 + (wall.side === 'left' ? 500 : 0));
  const isNight = darkness > 0.5;
  drawFrame(wall, trim);
  drawSky(wall, sky);

  if (isNight) {
    drawStars(wall, random, darkness, now);
  }

  drawMoonOrSun(wall, isNight);
  drawCity(wall, random, sky, darkness);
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
