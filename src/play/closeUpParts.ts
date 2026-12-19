import { shadeColour } from '../drawing/colour';
import { type Area, fill } from '../drawing/paint';
import { COLOURS } from '../drawing/palette';
import type { Context2D, Point } from '../types';

// What the pictures of close-ups have in common.

export const INK = '#1b1730';
export const MARKER = '#ffc94d';

/** How thick the frame is. */
export const BORDER = 4;

/** Fills the area with a wooden frame, and ink inside it. */
export function drawFrame(context: Context2D, { left, top, width, height }: Area): void {
  fill(context, left, top + 1, width, height - 2, INK);
  fill(context, left + 1, top, width - 2, height, INK);
  fill(context, left + 1, top + 1, width - 2, height - 2, COLOURS.wood);
  fill(context, left + 1, top + 1, width - 2, 1, shadeColour(COLOURS.wood, 0.35));
  fill(context, left + 1, top + height - 2, width - 2, 1, COLOURS.darkWood);
  fill(context, left + BORDER - 1, top + BORDER - 1, width - BORDER * 2 + 2, height - BORDER * 2 + 2, INK);
}

/** The same arrow as above the player in the room. Its tip is at the point. */
export function drawArrow(context: Context2D, { x, y }: Point): void {
  fill(context, x - 4, y - 5, 8, 3, INK);
  fill(context, x - 2, y - 2, 4, 2, INK);
  fill(context, x - 3, y - 4, 6, 1, MARKER);
  fill(context, x - 2, y - 3, 4, 1, MARKER);
  fill(context, x - 1, y - 2, 2, 1, MARKER);
}
