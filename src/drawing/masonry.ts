import { getTileNumber } from '../random';
import type { Context2D, Point, Vector } from '../types';
import { mixColours, shadeColour } from './colour';

// The side of a quay in the storm drains: a rim of stone on rows of bricks, which are wet and mossy where they stand in
// the water.

const MOSS = '#3f8f76';
const WATER_LINE = '#6fd6e0';
const GLOOP = '#7df0b8';
const PIPE = '#5f6890';
const HOLE = '#120f22';

/** The share of the tiles of a quay with a pipe in their side, out of which gloop runs into the water. */
const PIPE_SHARE = 0.14;

/** How far below the upper edge of the quay the top of a pipe is, and how wide and high the pipe is, in pixels. */
const PIPE_TOP = 4;
const PIPE_SIZE = 5;

/** How high the rim is, and a row of bricks with its seam, in pixels. */
const RIM = 3;
const ROW = 4;

/** How long a brick is with its seam, in pixels along the side. */
const BRICK = 8;

/** How many of the lowest pixels are wet. */
const WET = 4;

/**
 * Draws one tile of the side of a quay, between both ends of its upper edge. Its lowest pixels are in the water. The
 * tile decides which bricks are darker, and where moss grows.
 */
export function drawMasonry(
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
  const seed = slope > 0 ? 81 : 82;
  const seam = shadeColour(colour, -0.34);
  const rim = shadeColour(colour, 0.3);

  for (let i = 0; i < width; i++) {
    const x = Math.round(left[0]) + i;
    const top = Math.round(left[1] + i * slope);
    // Counted along the whole quay, so that bricks go on from one tile to the next.
    const along = (slope > 0 ? tile.x : -tile.y) * width + i;

    context.fillStyle = rim;
    context.fillRect(x, top, 1, RIM - 1);
    context.fillStyle = shadeColour(colour, 0.08);
    context.fillRect(x, top + RIM - 1, 1, 1);

    for (let y = RIM; y < height; y++) {
      const row = Math.floor((y - RIM) / ROW);
      const shifted = along + (row % 2 ? BRICK / 2 : 0);
      const brick = Math.floor(shifted / BRICK);
      const isSeam = (y - RIM) % ROW === ROW - 1 || ((shifted % BRICK) + BRICK) % BRICK === 0;
      const wetness = Math.max(0, (y - (height - WET - 1)) / WET);
      const shade = getTileNumber(brick, row, seed) * 0.16 - 0.08;
      const hasMoss = wetness > 0 && getTileNumber(along >> 1, y, seed + 2) < wetness * 0.7;
      const dry = isSeam ? seam : shadeColour(colour, shade);
      context.fillStyle = hasMoss ? MOSS : mixColours(dry, '#0e1a2e', wetness * 0.55);
      context.fillRect(x, top + y, 1, 1);
    }

    // Where the water touches the bricks, it catches some light.
    if (getTileNumber(along >> 1, tile.x + tile.y, seed + 4) < 0.7) {
      context.fillStyle = mixColours(WATER_LINE, '#0e1a2e', 0.45);
      context.fillRect(x, top + height - 1, 1, 1);
    }
  }

  if (getTileNumber(tile.x, tile.y, seed + 6) < PIPE_SHARE && height > PIPE_TOP + PIPE_SIZE + 2) {
    drawPipe(
      context,
      [Math.round(left[0]) + Math.floor(width / 2) - 2, Math.round(left[1] + (width / 2) * slope)],
      height,
    );
  }
}

/** Draws the round mouth of a pipe, and the gloop that runs out of it down into the water. */
function drawPipe(context: Context2D, [x, top]: Vector, height: number): void {
  const y = top + PIPE_TOP;
  context.fillStyle = PIPE;
  context.fillRect(x + 1, y, PIPE_SIZE - 2, PIPE_SIZE);
  context.fillRect(x, y + 1, PIPE_SIZE, PIPE_SIZE - 2);
  context.fillStyle = HOLE;
  context.fillRect(x + 1, y + 1, PIPE_SIZE - 2, PIPE_SIZE - 2);
  context.fillStyle = GLOOP;
  context.fillRect(x + 1, y + PIPE_SIZE - 2, PIPE_SIZE - 2, 1);
  context.fillRect(x + 2, y + PIPE_SIZE - 1, 2, top + height - (y + PIPE_SIZE - 1));
  // Where it lands, it spreads over the water.
  context.fillStyle = mixColours(GLOOP, '#0e1a2e', 0.3);
  context.fillRect(x, top + height, PIPE_SIZE + 1, 1);
  context.fillRect(x + 1, top + height + 1, PIPE_SIZE - 2, 1);
}
