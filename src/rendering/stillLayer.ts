import { getContext } from '../drawing/canvas';
import type { Context2D, RoomShape, Vector } from '../types';
import { room } from '../world/state';
import { getRoomBounds, IMAGE_MARGIN } from './roomBounds';
import { view } from './view';

// Furniture that lies on the floor or hangs on a wall is drawn pixel by pixel, which takes too long to do in every frame.
// So a layer is a picture of all that stands still, as large as the room.

export interface StillLayer {
  /** Paints the layer again if the key is another one than before, or if it is of another room. */
  prepare: (key: string) => void;
  /** Draws the layer where it is in the view. */
  draw: (context: Context2D, key: string) => void;
}

/**
 * Creates a layer for the current room. The key has to be different whenever the picture is, and is empty if there is
 * nothing to paint. The origin is where the back corner of tile 0,0 is on the layer.
 */
export function createStillLayer(paint: (context: Context2D, origin: Vector) => void): StillLayer {
  const canvas = document.createElement('canvas');
  const layerContext = getContext(canvas);
  let painted: { key: string; shape: RoomShape; start: Vector } | null = null;

  function prepare(key: string): void {
    const { shape } = room;

    if (!key || (painted?.key === key && painted.shape === shape)) {
      return;
    }

    const { left, right, top, bottom } = getRoomBounds(shape);
    const start: Vector = [left - IMAGE_MARGIN, top - IMAGE_MARGIN];

    // This also empties the canvas.
    canvas.width = right - left + IMAGE_MARGIN * 2;
    canvas.height = bottom - top + IMAGE_MARGIN * 2;
    paint(layerContext, [-start[0], -start[1]]);
    painted = { key, shape, start };
  }

  return {
    prepare,
    draw(context, key) {
      prepare(key);

      if (key && painted) {
        context.drawImage(canvas, view.originX + painted.start[0], view.originY + painted.start[1]);
      }
    },
  };
}
