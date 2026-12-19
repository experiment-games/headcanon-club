import type { Line3D, Point3D, Vector } from '../types';

/**
 * Where cloth hangs when nothing pushes against it. Sizes are in tiles from the middle, and heights are in pixels, a
 * whole number of them apart.
 */
export interface RestingCloth {
  x: number;
  y: number;
  hem: RestingEdge;
  waist: RestingEdge;
  /** How much of the corners is cut off, in tiles. */
  chamfer: number;
}

interface RestingEdge {
  z: number;
  width: number;
  depth: number;
}

/** One slice of cloth. Its outlines have the same number of corners. */
export interface ClothSlice {
  bottom: Vector[];
  top: Vector[];
  minZ: number;
  maxZ: number;
}

/** The room between a leg and the cloth over it, in tiles. */
const CLOTH_THICKNESS = 0.015;

const SIDE_COUNT = 8;

/** The directions that the sides of the cloth face. */
const DIRECTIONS = Array.from({ length: SIDE_COUNT }, (_value, i): Vector => {
  const angle = (i / SIDE_COUNT) * Math.PI * 2;

  return [Math.cos(angle), Math.sin(angle)];
});

function getRestingDistance({ width, depth }: RestingEdge, chamfer: number, [x, y]: Vector): number {
  const alongX = Math.abs(x);
  const alongY = Math.abs(y);

  return Math.max(alongX * depth + alongY * (width - chamfer), alongX * (depth - chamfer) + alongY * width);
}

/** Keeps the part of a line above a height. */
function cutBelow([start, end]: Line3D, z: number): Point3D[] {
  const kept = [start, end].filter((point) => point.z >= z);

  if (kept.length === 1) {
    const amount = (z - start.z) / (end.z - start.z);
    kept.push({ x: start.x + (end.x - start.x) * amount, y: start.y + (end.y - start.y) * amount, z });
  }

  return kept;
}

/** How far the cloth has to reach in a direction at every height, from the hem to the waist. */
function getReaches({ x, y, hem, waist, chamfer }: RestingCloth, legPoints: Point3D[], direction: Vector): number[] {
  const highest = waist.z - hem.z;
  const reaches = new Array<number>(highest + 1).fill(-Infinity);
  reaches[0] = getRestingDistance(hem, chamfer, direction);
  reaches[highest] = getRestingDistance(waist, chamfer, direction);

  for (const point of legPoints) {
    // Slices are a whole pixel high, so a leg has to fit from the top of its slice.
    const height = Math.min(highest, Math.ceil(point.z - hem.z));
    const distance = (point.x - x) * direction[0] + (point.y - y) * direction[1] + CLOTH_THICKNESS;
    reaches[height] = Math.max(reaches[height], distance);
  }

  // Cloth falls straight down from what pushes it out.
  for (let height = highest - 1; height >= 0; height--) {
    reaches[height] = Math.max(reaches[height], reaches[height + 1]);
  }

  return reaches;
}

/** Pulls cloth tight between every two heights, so that it has no dents. */
function pullTight(reaches: number[]): number[] {
  return reaches.map((reach, height) => {
    let distance = reach;

    for (let lower = 0; lower < height; lower++) {
      for (let upper = height + 1; upper < reaches.length; upper++) {
        const amount = (height - lower) / (upper - lower);
        distance = Math.max(distance, reaches[lower] + (reaches[upper] - reaches[lower]) * amount);
      }
    }

    return distance;
  });
}

/** The corners between sides that are each at a distance from the middle. */
function createOutline({ x, y }: RestingCloth, distances: number[]): Vector[] {
  return DIRECTIONS.map(([directionX, directionY], i) => {
    const next = (i + 1) % SIDE_COUNT;
    const [nextX, nextY] = DIRECTIONS[next];
    const sine = directionX * nextY - directionY * nextX;

    return [
      x + (distances[i] * nextY - distances[next] * directionY) / sine,
      y + (distances[next] * directionX - distances[i] * nextX) / sine,
    ];
  });
}

/**
 * Hangs cloth around the waist and over the legs, given the edges of those legs. The legs push it out, and it falls
 * straight down from there, so that no part of a leg above the hem is ever outside it.
 */
export function drapeCloth(cloth: RestingCloth, legEdges: Line3D[]): ClothSlice[] {
  const { hem, waist } = cloth;
  const legPoints = legEdges.flatMap((edge) => cutBelow(edge, hem.z));
  const sides = DIRECTIONS.map((direction) => pullTight(getReaches(cloth, legPoints, direction)));

  const outlines = Array.from({ length: waist.z - hem.z + 1 }, (_value, height) =>
    createOutline(
      cloth,
      sides.map((distances) => distances[height]),
    ),
  );

  return outlines.slice(1).map((top, height) => {
    const minZ = hem.z + height;

    return { bottom: outlines[height], top, minZ, maxZ: minZ + 1 };
  });
}
