import { DOOR_HEIGHT } from '../config';
import { getTileNumber } from '../random';
import { shadeColour } from './colour';
import { GLASSHOUSE } from './palette';
import { shadeWall, type WallSurface } from './walls';

// A wall of glass between white bars, on a low wall of bricks, like the greenhouse has outside. This draws all of it
// except for what can be seen through the panes.

/** A pane of glass, in tiles from the left edge of its wall and in pixels above its base. */
export interface Pane {
  left: number;
  right: number;
  bottom: number;
  top: number;
  /** Whether its upper corners are round. */
  isArched: boolean;
}

/** The width of a pixel along a wall, in tiles. */
export const PIXEL = 1 / 16;

const POST_WIDTH = 3 * PIXEL;
const BRICKS_TOP = 15;
const SILL_TOP = 19;

/** The beam along the top, and the arched panes right below it, in pixels. */
const BEAM_HEIGHT = 5;
const ARCHED_HEIGHT = 18;
const BAR_HEIGHT = 2;

/** About how high the other panes are. They share what is left of a wall, which is more where the floor is lower. */
const PANE_HEIGHT = 32;

const BRICK_HEIGHT = 4;
const BRICK_WIDTH = 7 * PIXEL;

const DOOR_STEP = '#c9c6d6';
const DOOR_HANDLE = '#ffd84a';

/** The glass in both halves of the door. */
const DOOR_GLASS = { bottom: 14, top: DOOR_HEIGHT - 4, isArched: false };
const DOOR_GLASS_PLACES = [
  { left: 2 * PIXEL, right: 7 * PIXEL },
  { left: 9 * PIXEL, right: 14 * PIXEL },
];

/** Where the panes above each other start and end, from the bottom up. */
function listRows(height: number): Pick<Pane, 'bottom' | 'top' | 'isArched'>[] {
  const archedBottom = height - BEAM_HEIGHT - ARCHED_HEIGHT;
  const space = archedBottom - SILL_TOP;
  const count = Math.max(1, Math.round(space / PANE_HEIGHT));

  const rows = Array.from({ length: count }, (_value, i) => ({
    bottom: SILL_TOP + Math.round((space * i) / count),
    top: SILL_TOP + Math.round((space * (i + 1)) / count) - BAR_HEIGHT,
    isArched: false,
  }));

  return [...rows, { bottom: archedBottom, top: height - BEAM_HEIGHT, isArched: true }];
}

/** All glass in a wall. Above the door there is none, because its sign is there. The door is null in another wall. */
export function listPanes(length: number, height: number, doorAcross: number | null): Pane[] {
  const rows = listRows(height);

  return Array.from({ length }, (_value, i) =>
    i === doorAcross
      ? DOOR_GLASS_PLACES.map(({ left, right }) => ({ ...DOOR_GLASS, left: i + left, right: i + right }))
      : rows.map((row) => ({ ...row, left: i + POST_WIDTH / 2, right: i + 1 - POST_WIDTH / 2 })),
  ).flat();
}

function drawBricks({ side, start, end, fill }: WallSurface, base: number): void {
  const length = end - start;
  const colour = shadeWall(side, GLASSHOUSE.brick);
  fill(0, length, -base, BRICKS_TOP, shadeColour(colour, -0.28));

  for (let row = 0; BRICKS_TOP - row * BRICK_HEIGHT > -base; row++) {
    const top = BRICKS_TOP - row * BRICK_HEIGHT;
    const bottom = Math.max(-base, top - BRICK_HEIGHT + 1);

    for (let i = -1; i < length / BRICK_WIDTH; i++) {
      const left = (i + (row % 2) / 2) * BRICK_WIDTH;
      const right = Math.min(length, left + BRICK_WIDTH - PIXEL);
      const shade = getTileNumber(i + start * 7, row, side === 'left' ? 8 : 9) * 0.22 - 0.12;

      if (right > Math.max(0, left)) {
        fill(Math.max(0, left), right, bottom, top, shadeColour(colour, shade));
      }
    }
  }
}

/** Draws everything around the panes. Where steps go down along the wall, it starts below its base. */
export function drawGlassFrame(surface: WallSurface, { base, height }: { base: number; height: number }): void {
  const { side, start, end, fill } = surface;
  const length = end - start;
  const frame = shadeWall(side, GLASSHOUSE.frame);
  const shadow = shadeColour(frame, -0.22);
  const beamBottom = height - BEAM_HEIGHT;
  drawBricks(surface, base);

  // The sill
  fill(0, length, BRICKS_TOP - 1, BRICKS_TOP, shadeColour(shadeWall(side, GLASSHOUSE.brick), -0.45));
  fill(0, length, BRICKS_TOP, height, frame);
  fill(0, length, BRICKS_TOP, BRICKS_TOP + 1, shadow);

  for (let i = 0; i <= length; i++) {
    fill(Math.max(0, i + PIXEL / 2), Math.min(length, i + POST_WIDTH / 2), SILL_TOP, beamBottom, shadow);
  }

  for (const { bottom } of listRows(height).slice(1)) {
    fill(0, length, bottom - BAR_HEIGHT, bottom - BAR_HEIGHT + 1, shadow);
  }

  fill(0, length, beamBottom, beamBottom + 1, shadow);
  fill(0, length, height - 2, height - 1, shadeColour(frame, -0.1));
}

/** Draws a door with two halves, except for the glass in it. The surface is as wide as the door. */
export function drawGlassDoor({ side, fill }: WallSurface): void {
  const green = shadeWall(side, GLASSHOUSE.door);
  const dark = shadeColour(green, -0.3);
  fill(-PIXEL, 1 + PIXEL, 0, DOOR_HEIGHT + 2, dark);
  fill(0, 1, 0, DOOR_HEIGHT, green);
  fill(0, 1, DOOR_HEIGHT - 1, DOOR_HEIGHT, shadeColour(green, 0.25));
  fill(0.5 - PIXEL / 2, 0.5 + PIXEL / 2, 2, DOOR_HEIGHT - 1, dark);

  for (const { left, right } of DOOR_GLASS_PLACES) {
    fill(left, right, 4, 11, dark);
    fill(left, right - PIXEL, 4, 10, shadeColour(green, 0.1));
  }

  fill(0, 1, 0, 2, shadeWall(side, DOOR_STEP));
  fill(0.5 - 2 * PIXEL, 0.5 - PIXEL, 24, 28, DOOR_HANDLE);
  fill(0.5 + PIXEL, 0.5 + 2 * PIXEL, 24, 28, DOOR_HANDLE);
}
