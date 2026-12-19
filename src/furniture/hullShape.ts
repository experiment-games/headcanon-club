import { shadeColour } from '../drawing/colour';
import type { Vector } from '../types';
import type { ShapeBuilder } from './definition';

/** The outline of a boat that points towards +x, at one height. In tiles. */
export interface HullLevel {
  stern: number;
  bow: number;
  halfWidth: number;
}

/** The part of a boat between two places along x. Without a limit, it goes on to that end of the boat. */
export interface HullRange {
  minX?: number;
  maxX?: number;
}

/** How wide the flat stern is, as a part of the widest place, and how far along the boat that place is. */
const STERN_WIDTH = 0.74;
const WIDEST = 0.42;

/** Above 1, so that the sides meet in a point. */
const BOW_SHARPNESS = 2.2;

const SIDE_POINTS = 12;

/** How wide a plank and the seam next to it are, in tiles. */
const PLANK_WIDTH = 0.21;
const SEAM_WIDTH = 0.06;

/** How far out the side is, as a part of the half width, at a place along the boat from 0 (stern) to 1 (bow). */
function getReach(along: number): number {
  if (along < WIDEST) {
    return STERN_WIDTH + (1 - STERN_WIDTH) * Math.sin(((along / WIDEST) * Math.PI) / 2);
  }

  return 1 - ((along - WIDEST) / (1 - WIDEST)) ** BOW_SHARPNESS;
}

function getAlong({ stern, bow }: HullLevel, x: number): number {
  return Math.max(0, Math.min(1, (x - stern) / (bow - stern)));
}

/** How far the side of a boat is from its middle at a place along x, in tiles. */
export function getHullHalfWidth(level: HullLevel, x: number): number {
  return getReach(getAlong(level, x)) * level.halfWidth;
}

/** The level that is a thickness further in on all sides. */
export function getInnerLevel({ stern, bow, halfWidth }: HullLevel, thickness: number): HullLevel {
  return { stern: stern + thickness, bow: bow - thickness * 1.8, halfWidth: halfWidth - thickness };
}

/** One side of a boat from stern to bow, with more points where it bends towards the bow. */
function createSide(level: HullLevel, middleY: number, direction: number, range: HullRange): Vector[] {
  const { stern, bow, halfWidth } = level;
  const from = getAlong(level, range.minX ?? stern);
  const to = getAlong(level, range.maxX ?? bow);

  return Array.from({ length: SIDE_POINTS }, (_value, i): Vector => {
    const along = from + (to - from) * (1 - (1 - i / (SIDE_POINTS - 1)) ** 1.6);

    return [stern + (bow - stern) * along, middleY + direction * getReach(along) * halfWidth];
  });
}

/** The outline of a boat or a part of it. It always has the same number of corners. */
export function createHullOutline(level: HullLevel, middleY: number, range: HullRange = {}): Vector[] {
  return [...createSide(level, middleY, -1, range), ...createSide(level, middleY, 1, range).toReversed()];
}

/** Adds the side of a hull that is open at the top. Both levels are the outside. A part of a boat has no ends. */
export function addHullSides(
  { addPrism }: ShapeBuilder,
  middleY: number,
  [lower, upper]: [HullLevel, HullLevel],
  [minZ, maxZ]: Vector,
  thickness: number,
  colour: string,
  range: HullRange = {},
): void {
  const levels = [lower, upper];

  const addWall = (getEdge: (level: HullLevel) => [Vector, Vector]) => {
    const [bottom, top] = levels.map((level) => {
      const [first, second] = getEdge(level);
      const [innerFirst, innerSecond] = getEdge(getInnerLevel(level, thickness));

      return [first, second, innerSecond, innerFirst];
    });
    addPrism(bottom, top, minZ, maxZ, colour);
  };

  for (const direction of [-1, 1]) {
    for (let i = 0; i < SIDE_POINTS - 1; i++) {
      addWall((level) => {
        const side = createSide(level, middleY, direction, range);

        return [side[i], side[i + 1]];
      });
    }
  }

  if (range.minX === undefined) {
    addWall((level) => [createSide(level, middleY, -1, range)[0], createSide(level, middleY, 1, range)[0]]);
  }
}

/** Keeps the part of a convex outline between two places along y. */
function cutOutline(outline: Vector[], minY: number, maxY: number): Vector[] {
  const keep = (corners: Vector[], getDistance: (corner: Vector) => number) =>
    corners.flatMap((corner, i) => {
      const next = corners[(i + 1) % corners.length];
      const distance = getDistance(corner);
      const nextDistance = getDistance(next);
      const kept: Vector[] = distance >= 0 ? [corner] : [];

      if (distance >= 0 !== nextDistance >= 0) {
        const amount = distance / (distance - nextDistance);
        kept.push([corner[0] + (next[0] - corner[0]) * amount, corner[1] + (next[1] - corner[1]) * amount]);
      }

      return kept;
    });

  return keep(
    keep(outline, ([, y]) => y - minY),
    ([, y]) => maxY - y,
  );
}

/** Adds a floor of planks that run along x, with a seam between them. Start a shape first. */
export function addPlanks({ addPrism }: ShapeBuilder, outline: Vector[], z: number, colour: string): void {
  const sides = outline.map(([, y]) => y);
  const seam = shadeColour(colour, -0.16);
  let y = Math.min(...sides);

  for (let i = 0; y < Math.max(...sides); i++) {
    const width = i % 2 ? SEAM_WIDTH : PLANK_WIDTH;
    const plank = cutOutline(outline, y, y + width);

    if (plank.length >= 3) {
      addPrism(plank, plank, z, z + 1, i % 2 ? seam : colour);
    }

    y += width;
  }
}
