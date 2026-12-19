import type { Bounds } from './background';
import type { View } from './view';

const MAXIMUM_SCALE = 4;

/** Space to keep free on each side of the room, in low-resolution pixels. */
const MARGIN_X = 4;
const MARGIN_Y = 11;

/** How much higher than the middle the room is, in CSS pixels, because the toolbar is larger than what is at the top. */
const RAISE = 14;

export interface Size {
  width: number;
  height: number;
}

/** Centres the room in the view, or puts it as far from the start as the free part allows. */
function getStart(viewLength: number, freeLength: number, roomLength: number, margin: number): number {
  const centred = (viewLength - roomLength) / 2;
  const lastFitting = Math.max(margin, freeLength - margin - roomLength);

  return Math.min(centred, lastFitting);
}

/**
 * Fits a room in the free part of the stage, which starts at the top left, at the largest whole scale. The sizes are in
 * CSS pixels.
 */
export function fitRoom(stage: Size, free: Size, { left, right, top, bottom }: Bounds): View {
  const roomWidth = right - left;
  const roomHeight = bottom - top;

  const fittingScale = Math.floor(
    Math.min(free.width / (roomWidth + MARGIN_X * 2), free.height / (roomHeight + MARGIN_Y * 2)),
  );

  const scale = Math.max(1, Math.min(MAXIMUM_SCALE, fittingScale));
  const width = Math.ceil(stage.width / scale);
  const height = Math.ceil(stage.height / scale);
  const raisedHeight = height - (RAISE * 2) / scale;

  return {
    scale,
    width,
    height,
    originX: Math.round(getStart(width, free.width / scale, roomWidth, MARGIN_X) - left),
    originY: Math.round(getStart(raisedHeight, free.height / scale, roomHeight, MARGIN_Y) - top),
  };
}
