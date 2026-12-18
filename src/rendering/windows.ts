import { mixColours, shadeColour, withAlpha } from '../drawing/colour';
import { fillEllipse } from '../drawing/pixels';
import { createRandom } from '../random';
import type { Context2D, Vector } from '../types';
import type { Sky } from './sky';
import { fillWall, toWallScreen, type WallSide } from './walls';

interface RoomWindow {
  side: WallSide;
  /** In tiles from the back corner. */
  start: number;
  end: number;
}

const WINDOWS: RoomWindow[] = [
  { side: 'right', start: 1.4, end: 3.4 },
  { side: 'right', start: 7.8, end: 9.8 },
  { side: 'left', start: 7.4, end: 9.2 },
];

const MOON_WINDOW = 0;
const SUN_WINDOW = 1;

const WINDOW_BOTTOM = 38;
const WINDOW_TOP = 66;
const WINDOW_HEIGHT = WINDOW_TOP - WINDOW_BOTTOM;

function getTrimColour(side: WallSide, trim: string): string {
  return side === 'left' ? shadeColour(trim, -0.12) : trim;
}

/** The screen corners of every window, to let light through. */
export function getWindowCorners(): Vector[][] {
  return WINDOWS.map(({ side, start, end }) => [
    toWallScreen(side, start, WINDOW_BOTTOM),
    toWallScreen(side, end, WINDOW_BOTTOM),
    toWallScreen(side, end, WINDOW_TOP),
    toWallScreen(side, start, WINDOW_TOP),
  ]);
}

/** Draws the parts of the windows that never change. */
export function drawWindowFrames(context: Context2D, trim: string): void {
  for (const { side, start, end } of WINDOWS) {
    const colour = getTrimColour(side, trim);
    fillWall(context, side, start - 0.1, end + 0.1, WINDOW_BOTTOM - 3, WINDOW_TOP + 3, colour);
    fillWall(context, side, start - 0.18, end + 0.18, WINDOW_BOTTOM - 5, WINDOW_BOTTOM - 3, shadeColour(colour, -0.2));
  }
}

function drawPixel(context: Context2D, [x, y]: Vector, colour: string): void {
  context.fillStyle = colour;
  context.fillRect(Math.round(x), Math.round(y), 1, 1);
}

function drawSky(context: Context2D, { side, start, end }: RoomWindow, sky: Sky): void {
  for (let i = 0; i < 4; i++) {
    const bottom = WINDOW_BOTTOM + (WINDOW_HEIGHT * i) / 4;
    const top = WINDOW_BOTTOM + (WINDOW_HEIGHT * (i + 1)) / 4;
    fillWall(context, side, start, end, bottom, top, mixColours(sky.bottom, sky.top, i / 3));
  }
}

function drawStars(
  context: Context2D,
  { side, start, end }: RoomWindow,
  random: () => number,
  darkness: number,
  now: number,
): void {
  for (let i = 0; i < 8; i++) {
    const distance = start + 0.1 + random() * (end - start - 0.2);
    const height = WINDOW_BOTTOM + 12 + random() * (WINDOW_HEIGHT - 14);
    const twinkle = 0.5 + 0.5 * Math.sin(now * 2 + i * 1.7);
    const colour = withAlpha('#fff8d6', (darkness - 0.5) * 2 * twinkle);
    drawPixel(context, toWallScreen(side, distance, height), colour);
  }
}

function drawCity(
  context: Context2D,
  { side, start, end }: RoomWindow,
  random: () => number,
  sky: Sky,
  darkness: number,
): void {
  const buildingCount = Math.round((end - start) * 5);
  const buildingWidth = (end - start) / buildingCount;
  const colour = mixColours('#191638', sky.bottom, 0.2);

  for (let i = 0; i < buildingCount; i++) {
    const height = 5 + Math.floor(random() * 13);
    const buildingStart = start + buildingWidth * i;
    const buildingColour = i % 2 ? colour : shadeColour(colour, -0.25);
    fillWall(
      context,
      side,
      buildingStart,
      start + buildingWidth * (i + 1),
      WINDOW_BOTTOM,
      WINDOW_BOTTOM + height,
      buildingColour,
    );

    if (darkness > 0.3) {
      for (let j = 0; j < 2; j++) {
        const lightDistance = buildingStart + 0.04 + random() * 0.1;
        const lightHeight = WINDOW_BOTTOM + 2 + random() * (height - 3);

        if (random() > 0.35) {
          drawPixel(context, toWallScreen(side, lightDistance, lightHeight), '#ffd778');
        }
      }
    }
  }
}

function drawCrossbars(context: Context2D, { side, start, end }: RoomWindow, trim: string): void {
  const colour = getTrimColour(side, trim);
  const middle = (start + end) / 2;
  const barBottom = WINDOW_BOTTOM + WINDOW_HEIGHT * 0.6;
  fillWall(context, side, middle - 0.05, middle + 0.05, WINDOW_BOTTOM, WINDOW_TOP, colour);
  fillWall(context, side, start, end, barBottom, barBottom + 2, colour);
}

/** Draws the view outside, which changes with the time of day. */
export function drawWindows(context: Context2D, sky: Sky, darkness: number, trim: string, now: number): void {
  WINDOWS.forEach((roomWindow, i) => {
    const { side, start } = roomWindow;
    const random = createRandom(31 + i * 7);
    const isNight = darkness > 0.5;
    drawSky(context, roomWindow, sky);

    if (isNight) {
      drawStars(context, roomWindow, random, darkness, now);
    }

    if (isNight && i === MOON_WINDOW) {
      const [x, y] = toWallScreen(side, start + 0.5, WINDOW_TOP - 8);
      fillEllipse(context, x, y, 2, 2, '#f3f0d8');
    }

    if (darkness < 0.5 && i === SUN_WINDOW) {
      const [x, y] = toWallScreen(side, start + 1.4, WINDOW_TOP - 9);
      fillEllipse(context, x, y, 3, 3, '#fff1a8');
    }

    drawCity(context, roomWindow, random, sky, darkness);
    drawCrossbars(context, roomWindow, trim);
  });
}
