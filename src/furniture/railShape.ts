import type { ShapeBuilder } from './definition';
import { DRAIN, type Stretch } from './drainShape';

/** The railing of the storm drains: where it is across its spot, in tiles, and how high its top is, in pixels. */
export const RAIL = { middle: 0.5, top: 12 };

/** How thick a bar of the railing is, in tiles. */
const BAR = 0.03;

/** A post of the railing in the middle of its spot across, which can be a few pixels higher than the railing. */
export function addRailPost({ startShape, addBox }: ShapeBuilder, y: number, extra = 0): void {
  const top = RAIL.top + 1 + extra;
  startShape();
  addBox(RAIL.middle - 0.09, y - 0.09, 0, RAIL.middle + 0.09, y + 0.09, 1.5, DRAIN.iron, { chamfer: 0.03 });
  addBox(RAIL.middle - 0.05, y - 0.05, 1.5, RAIL.middle + 0.05, y + 0.05, top, DRAIN.iron);
  addBox(RAIL.middle - 0.07, y - 0.07, top, RAIL.middle + 0.07, y + 0.07, top + 1.5, DRAIN.lightIron, { bevel: 0.03 });
}

/**
 * The bars of the railing along a stretch of its spot: a rail on top with a tube of light under it, and a bar halfway.
 * The stretch goes along y, or along x.
 */
export function addRails({ startShape, addBox }: ShapeBuilder, { start, end, isAlongX }: Stretch): void {
  const add = (half: number, bottom: number, top: number, colour: string, isGlowing = false) => {
    const [from, to] = [RAIL.middle - half, RAIL.middle + half];
    startShape();

    if (isAlongX) {
      addBox(start, from, bottom, end, to, top, colour, { isGlowing });
    } else {
      addBox(from, start, bottom, to, end, top, colour, { isGlowing });
    }
  };

  add(BAR, 5, 6.5, DRAIN.lightIron);
  add(BAR * 0.8, RAIL.top - 2.5, RAIL.top - 1, DRAIN.cyan, true);
  add(BAR * 1.4, RAIL.top - 1, RAIL.top + 0.5, DRAIN.lightIron);
}

/** A little lamp on top of a post in the middle of its spot, which is 3 pixels higher than the railing. */
export function addRailLamp({ startShape, addBox }: ShapeBuilder): void {
  const z = RAIL.top + 5.5;
  startShape();
  addBox(RAIL.middle - 0.055, RAIL.middle - 0.055, z, RAIL.middle + 0.055, RAIL.middle + 0.055, z + 3, DRAIN.cyan, {
    isGlowing: true,
  });
  startShape();
  addBox(RAIL.middle - 0.075, RAIL.middle - 0.075, z + 3, RAIL.middle + 0.075, RAIL.middle + 0.075, z + 4, DRAIN.iron, {
    bevel: 0.03,
  });
}
