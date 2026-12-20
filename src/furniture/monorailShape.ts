import { TILE_LENGTH } from '../config';
import { mixColours, shadeColour } from '../drawing/colour';
import type { BoxShape } from '../drawing/solids';
import type { Furniture } from '../types';
import type { FurnitureLight, ShapeBuilder, Surroundings } from './definition';

// What the monorail is made of. Its rail runs along y, so the station and the pieces of track line up when they stand
// at the same x and are turned the same way.

/** The beam that the train rides on: its middle along x, and how high it is. */
export const RAIL = { middle: 1.05, halfWidth: 0.24, bottom: 8, top: 14 };

/** How far apart the pillars are, in tiles. The first one of a piece is half of that from its start. */
export const PILLAR_DISTANCE = 4;

export const MONORAIL_COLOURS = {
  concrete: '#cdd2e2',
  shell: '#f3f6fc',
  slate: '#4d557f',
  dark: '#343b63',
  glass: '#2b3966',
  litGlass: '#ffe08a',
  strip: '#27b5c4',
  litStrip: '#6ff2ff',
};

/** Version 1 is for the dark, with light in its strips and windows. */
export function getLitVariant(_state: number, { isDark }: Surroundings): number {
  return isDark ? 1 : 0;
}

/** The soft light around a piece of the rail in the dark, which is as long as the pillars are apart. */
export function getRailLight(_furniture: Furniture, { isDark }: Surroundings): FurnitureLight | null {
  return isDark
    ? {
        z: RAIL.top,
        position: [RAIL.middle, PILLAR_DISTANCE / 2],
        radius: 46,
        colour: MONORAIL_COLOURS.litStrip,
        intensity: 0.45,
      }
    : null;
}

/** The colour and shape of a strip of light, which only glows in the dark. */
export function getStrip(isLit: boolean): { colour: string; shape: BoxShape } {
  return { colour: isLit ? MONORAIL_COLOURS.litStrip : MONORAIL_COLOURS.strip, shape: { isGlowing: isLit } };
}

/** A point on the side of something, seen along the rail: how far it is along x, and how high. */
export interface ProfilePoint {
  x: number;
  z: number;
}

/**
 * Adds a flat part that slants from one point to another, and reaches from one y to another. It is as thick as given,
 * in pixels, below the line between the points.
 */
export function addSlantedSlab(
  { addBox, turnParts }: ShapeBuilder,
  [from, to]: [ProfilePoint, ProfilePoint],
  [minY, maxY]: [number, number],
  thickness: number,
  colour: string,
  shape?: BoxShape,
): void {
  const run = to.x - from.x;
  const rise = (to.z - from.z) / TILE_LENGTH;
  const angle = (Math.atan2(rise, run) * 180) / Math.PI;
  const length = Math.hypot(run, rise);

  turnParts({ x: from.x, y: minY, z: from.z }, { forward: angle }, () =>
    addBox(from.x, minY, from.z - thickness, from.x + length, maxY, from.z, colour, shape),
  );
}

/** Adds a pillar under the rail, with a foot and a head that is as wide as the beam. */
export function addPillar({ startShape, addBox }: ShapeBuilder, y: number): void {
  const { middle, halfWidth, bottom } = RAIL;
  const { concrete, slate } = MONORAIL_COLOURS;
  startShape();
  addBox(middle - 0.3, y - 0.3, 0, middle + 0.3, y + 0.3, 2, slate, { chamfer: 0.1, bevel: 0.03 });
  startShape();
  addBox(middle - 0.15, y - 0.17, 2, middle + 0.15, y + 0.17, bottom - 3, concrete, { chamfer: 0.05 });
  addBox(middle - 0.15, y - 0.17, bottom - 3, middle + 0.15, y + 0.17, bottom, concrete, {
    chamfer: 0.05,
    taper: [0.15 - halfWidth, -0.1],
  });
  startShape();
  addBox(middle - 0.16, y - 0.18, 3, middle + 0.16, y + 0.18, 4, slate, { chamfer: 0.05 });
}

/** The colour of the haze far below, which a long pillar disappears into. */
const HAZE = '#1f1c40';

/** How high each part of a long pillar is, in pixels. Every part is a bit more the colour of the haze. */
const SHAFT_STEP = 10;

/** Adds a slender pillar under the rail that goes on below the floor, and fades into the haze towards its foot. */
export function addLongPillar({ startShape, addBox }: ShapeBuilder, y: number, depth: number): void {
  const { middle, halfWidth, bottom } = RAIL;
  const { concrete, slate } = MONORAIL_COLOURS;
  const stepCount = Math.ceil((depth + bottom - 3) / SHAFT_STEP);
  startShape();

  for (let i = 0; i < stepCount; i++) {
    const top = bottom - 3 - i * SHAFT_STEP;
    const colour = mixColours(concrete, HAZE, (i / (stepCount - 1)) ** 0.7);
    addBox(middle - 0.11, y - 0.12, Math.max(-depth, top - SHAFT_STEP), middle + 0.11, y + 0.12, top, colour, {
      chamfer: 0.04,
    });
  }

  addBox(middle - 0.11, y - 0.12, bottom - 3, middle + 0.11, y + 0.12, bottom, concrete, {
    chamfer: 0.04,
    taper: [0.11 - halfWidth, -0.1],
  });
  startShape();
  addBox(middle - 0.12, y - 0.13, 2, middle + 0.12, y + 0.13, 3, slate, { chamfer: 0.04 });
}

/**
 * Adds the rail from one y to another: a beam with a strip of light along both sides, and the track on top of it. A
 * collar goes around each end, where the next piece starts.
 */
export function addRail(shapes: ShapeBuilder, [start, end]: [number, number], isLit: boolean): void {
  const { startShape, addBox } = shapes;
  const { middle, halfWidth, bottom, top } = RAIL;
  const { concrete, slate, dark } = MONORAIL_COLOURS;
  const strip = getStrip(isLit);
  startShape();
  addBox(
    middle - halfWidth + 0.04,
    start,
    bottom,
    middle + halfWidth - 0.04,
    end,
    bottom + 2,
    shadeColour(concrete, -0.1),
  );
  addBox(middle - halfWidth, start, bottom + 2, middle + halfWidth, end, top, concrete);
  startShape();
  addBox(middle - 0.1, start, top, middle + 0.1, end, top + 0.6, dark);

  for (const side of [-1, 1]) {
    const x = middle + side * halfWidth;
    startShape();
    addBox(
      Math.min(x, x + side * 0.02),
      start,
      bottom + 3,
      Math.max(x, x + side * 0.02),
      end,
      bottom + 4,
      strip.colour,
      {
        ...strip.shape,
      },
    );
  }

  for (const y of [start, end - 0.14]) {
    startShape();
    addBox(middle - halfWidth - 0.03, y, bottom + 1, middle + halfWidth + 0.03, y + 0.14, top + 0.4, slate);
  }
}
