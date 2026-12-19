import { mixColours, shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import { shadeWall, type WallSurface } from '../../drawing/walls';
import type { WallDefinition } from '../definition';

const BRASS = COLOURS.mustard;

/** In tiles across the wall and in pixels above the floor. A tile is 16 pixels wide. */
const MIDDLE = { across: 0.75, height: 52 };
const RADIUS = 11;
const FRAME = 3;
const PIXEL = 1 / 16;

const DEEP = '#1f5f9e';
const SHALLOW = '#5fc0e0';

const FISH = ['.oo..o', 'okoooo', '.oo..o'];
const FISH_COLOURS: Record<string, string> = { o: '#ffa52e', k: '#1b1730' };

/** How long a fish takes to swim past, and how long it stays away, in seconds. */
const SWIM_SECONDS = 9;

/** Fills a circle row by row. The colour can be different for every height from its middle. */
function fillCircle(wall: WallSurface, radius: number, getColour: (height: number) => string): void {
  for (let row = -radius; row < radius; row++) {
    const halfWidth = Math.sqrt(Math.max(0, radius ** 2 - (row + 0.5) ** 2)) * PIXEL;
    const bottom = MIDDLE.height + row;
    wall.fill(MIDDLE.across - halfWidth, MIDDLE.across + halfWidth, bottom, bottom + 1, getColour(row));
  }
}

function isInGlass(pixel: number, row: number): boolean {
  return Math.hypot(pixel + 0.5, row + 0.5) < RADIUS - 1;
}

function drawPixel(wall: WallSurface, pixel: number, row: number, colour: string): void {
  if (isInGlass(pixel, row)) {
    const left = MIDDLE.across + pixel * PIXEL;
    wall.fill(left, left + PIXEL, MIDDLE.height + row, MIDDLE.height + row + 1, colour);
  }
}

/** A round window with the sea behind it, wherever it hangs. */
export default {
  name: 'Porthole',
  category: 'walls',
  searchWords: 'pirate ship window sea fish round',
  foundAt: 'treasure',
  isOnWall: true,
  width: 0,
  depth: 1.5,
  bottom: MIDDLE.height - RADIUS - FRAME - 1,
  top: MIDDLE.height + RADIUS + FRAME + 1,
  draw(wall, { now }) {
    const brass = shadeWall(wall.side, BRASS);
    fillCircle(wall, RADIUS + FRAME + 1, () => shadeColour(brass, -0.45));
    fillCircle(wall, RADIUS + FRAME, (row) => (row > 4 ? shadeColour(brass, 0.25) : brass));
    fillCircle(wall, RADIUS + 1, () => shadeColour(brass, -0.4));
    fillCircle(wall, RADIUS, (row) => mixColours(DEEP, SHALLOW, (row + RADIUS) / (RADIUS * 2)));

    // Sea grass
    for (const [pixel, height] of [
      [-6, 5],
      [-4, 7],
      [5, 6],
    ]) {
      for (let i = 0; i < height; i++) {
        const sway = Math.round(Math.sin(now * 1.5 + i * 0.6 + pixel));
        drawPixel(wall, pixel + (i > 2 ? sway : 0), -RADIUS + 1 + i, '#3fa06a');
      }
    }

    // A fish that swims past every now and then, with bubbles
    const progress = (now % SWIM_SECONDS) / SWIM_SECONDS;
    const fishLeft = Math.round(RADIUS + 6 - progress * 2 * (RADIUS + 12));
    const fishTop = 2 + Math.round(Math.sin(now * 2));

    FISH.forEach((row, rowIndex) => {
      [...row].forEach((letter, i) => {
        if (FISH_COLOURS[letter]) {
          drawPixel(wall, fishLeft + i, fishTop - rowIndex, FISH_COLOURS[letter]);
        }
      });
    });

    for (let i = 0; i < 3; i++) {
      const rise = (now * 4 + i * 8) % (RADIUS * 2);
      drawPixel(wall, 7 - i * 6, -RADIUS + Math.floor(rise), '#d9f4ff');
    }

    // Light on the glass, and bolts in the frame
    drawPixel(wall, -5, 6, '#e9fbff');
    drawPixel(wall, -6, 5, '#e9fbff');
    drawPixel(wall, -4, 7, '#e9fbff');

    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2 + 0.4;
      const across = MIDDLE.across + Math.cos(angle) * (RADIUS + 2) * PIXEL;
      const height = Math.round(MIDDLE.height + Math.sin(angle) * (RADIUS + 2));
      wall.fill(across - PIXEL / 2, across + PIXEL / 2, height, height + 1, shadeColour(brass, -0.5));
    }
  },
} satisfies WallDefinition;
