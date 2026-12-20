import { getTileNumber } from '../random';
import type { Context2D, Point, Vector } from '../types';
import { mixColours, shadeColour } from './colour';

// The side of the tower that a place high up is on. It disappears in the haze of the city below.

const NEON = '#ff6fae';
const HAZE = '#1f1c40';
const WARM = '#ffd98a';
const COOL = '#5ef2ff';

/** How high a storey is, and how large its windows are, in pixels. */
const STOREY = 15;
const WINDOW = { width: 5, height: 8 };
const WINDOWS_PER_TILE = 2;

/** Where the first windows are, below the edge of the roof. */
const PARAPET = 12;

/** Draws something that follows the slope of the wall, column by column. */
function fillAlong(
  context: Context2D,
  [x, y]: Vector,
  width: number,
  height: number,
  slope: number,
  colour: string,
): void {
  context.fillStyle = colour;

  for (let i = 0; i < width; i++) {
    context.fillRect(Math.round(x) + i, Math.round(y + i * slope), 1, height);
  }
}

/** Draws one tile of the wall, between both ends of its upper edge. The tile decides which windows are lit. */
export function drawFacade(
  context: Context2D,
  from: Vector,
  to: Vector,
  height: number,
  colour: string,
  tile: Point,
): void {
  const [left, right] = from[0] < to[0] ? [from, to] : [to, from];
  const width = Math.round(right[0] - left[0]);
  const slope = (right[1] - left[1]) / width;
  const seed = slope > 0 ? 71 : 72;
  const number = tile.x + tile.y * 3;

  // A ledge with a tube of light under it
  fillAlong(context, left, width, 4, slope, shadeColour(colour, 0.34));
  fillAlong(context, [left[0], left[1] + 5], width, 1, slope, NEON);
  fillAlong(context, [left[0], left[1] + 6], width, 1, slope, mixColours(colour, NEON, 0.35));

  for (let storey = 0; PARAPET + (storey + 1) * STOREY <= height; storey++) {
    const top = PARAPET + storey * STOREY;
    const haze = Math.min(0.85, top / height);
    fillAlong(context, [left[0], left[1] + top], width, STOREY, slope, mixColours(colour, HAZE, haze));
    fillAlong(context, [left[0], left[1] + top], width, 1, slope, mixColours(shadeColour(colour, 0.16), HAZE, haze));

    for (let i = 0; i < WINDOWS_PER_TILE; i++) {
      const chance = getTileNumber(number * WINDOWS_PER_TILE + i, storey, seed);
      const lit = chance < 0.42 ? WARM : COOL;
      const glass = mixColours(chance < 0.52 ? lit : '#2a2750', HAZE, haze * 0.8);
      const x = Math.round((i + 0.5) * (width / WINDOWS_PER_TILE) - WINDOW.width / 2);
      const place: Vector = [left[0] + x, left[1] + top + 4 + x * slope];
      fillAlong(context, place, WINDOW.width, WINDOW.height, slope, glass);
    }
  }
}
