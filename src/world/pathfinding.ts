import { CATALOGUE } from '../furniture/catalogue';
import { getFrontTile } from '../furniture/geometry';
import { getModelHeight } from '../furniture/model';
import type { Furniture, Point, Vector } from '../types';
import { isInsideRoom } from './room';
import { hasTile, isStepLevel } from './roomShapes';
import { room, tileMaps } from './state';

export const STRAIGHT_DIRECTIONS: Vector[] = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];

/** How high something can be for a broom to go over it, in pixels. */
const HIGHEST_BELOW_BROOM = 30;

const ALL_DIRECTIONS: Vector[] = [...STRAIGHT_DIRECTIONS, [1, 1], [-1, 1], [-1, -1], [1, -1]];

/** The facing (0-7) for each direction, as [deltaY + 1][deltaX + 1]. */
const FACINGS = [
  [5, 6, 7],
  [4, 0, 0],
  [3, 2, 1],
];

/** The facing for a step of at most one tile in each direction. */
export function getFacing(deltaX: number, deltaY: number): number {
  return FACINGS[deltaY + 1][deltaX + 1];
}

function toIndex({ x, y }: Point): number {
  return y * room.shape.width + x;
}

function toPoint(index: number): Point {
  const { width } = room.shape;

  return { x: index % width, y: Math.floor(index / width) };
}

function isSamePlace(first: Point, second: Point): boolean {
  return first.x === second.x && first.y === second.y;
}

/** Whether a piece is so low that someone on a broom goes over it. */
export function isBelowBroom({ type }: Furniture): boolean {
  return getModelHeight(CATALOGUE[type]) <= HIGHEST_BELOW_BROOM;
}

/** Whether someone can be on a tile. Those who fly also go over water, and over what is low. */
export function isPassable(x: number, y: number, isFlying: boolean): boolean {
  if (!isFlying) {
    return isInsideRoom(x, y) && !tileMaps.solid[y][x];
  }

  const obstacle = hasTile(room.shape, x, y) ? tileMaps.overhead[y][x] : null;

  return hasTile(room.shape, x, y) && (!obstacle || isBelowBroom(obstacle));
}

/** The tile that someone in a teleporter has to leave it by. Null for any other tile, and if something is in the way. */
function findWayOut({ x, y }: Point): Point | null {
  const furniture = tileMaps.solid[y][x];

  if (!furniture || !CATALOGUE[furniture.type].isTeleporter) {
    return null;
  }

  const front = getFrontTile(CATALOGUE[furniture.type], x, y, furniture.rotation);

  return isPassable(front.x, front.y, false) && isStepLevel(room.shape, { x, y }, front) ? front : null;
}

/** Whether nobody has to climb to get to a tile around this one. A diagonal step has to be level along both sides. */
function isLevelStep(from: Point, to: Point): boolean {
  const corners = [
    { x: to.x, y: from.y },
    { x: from.x, y: to.y },
  ];

  return corners.every(
    (corner) =>
      (isSamePlace(from, corner) || isStepLevel(room.shape, from, corner)) &&
      (isSamePlace(corner, to) || isStepLevel(room.shape, corner, to)),
  );
}

/** The tiles that can be reached from this one in a single step, without cutting corners. */
function getNeighbours({ x, y }: Point, seatTile: Point | null, isFlying: boolean): Point[] {
  const isFree = (tileX: number, tileY: number) => isPassable(tileX, tileY, isFlying);
  const wayOut = isFlying ? null : findWayOut({ x, y });

  if (wayOut) {
    return [wayOut];
  }

  return ALL_DIRECTIONS.filter(([deltaX, deltaY]) => {
    const isSeat = x + deltaX === seatTile?.x && y + deltaY === seatTile.y;
    const isDiagonal = deltaX !== 0 && deltaY !== 0;
    const cutsCorner = isDiagonal && (!isFree(x + deltaX, y) || !isFree(x, y + deltaY));

    const isLevel = isFlying || isLevelStep({ x, y }, { x: x + deltaX, y: y + deltaY });

    return (isSeat || isFree(x + deltaX, y + deltaY)) && !cutsCorner && isLevel;
  }).map(([deltaX, deltaY]) => ({ x: x + deltaX, y: y + deltaY }));
}

function findNearestTile(indexes: Iterable<number>, target: Point): number {
  let nearestIndex = -1;
  let nearestDistance = Infinity;

  for (const index of indexes) {
    const { x, y } = toPoint(index);
    const distance = Math.hypot(x - target.x, y - target.y);

    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearestIndex = index;
    }
  }

  return nearestIndex;
}

/**
 * Finds the shortest path in 8 directions (breadth-first search).
 * If the target can't be reached, returns the path to the nearest tile that can, or null when heading for a seat.
 */
export function findPath(start: Point, target: Point, isSeat = false, isFlying = false): Point[] | null {
  const startIndex = toIndex(start);
  const targetIndex = hasTile(room.shape, target.x, target.y) ? toIndex(target) : null;

  /** For every tile that can be reached, the tile it was reached from. Also the queue, as a Map keeps its order. */
  const previousTiles = new Map<number, number | null>([[startIndex, null]]);

  for (const index of previousTiles.keys()) {
    // The first way there is the shortest one.
    if (targetIndex !== null && previousTiles.has(targetIndex)) {
      break;
    }

    const tile = toPoint(index);

    // A seat can be walked onto, but not through.
    if (index !== startIndex && !isPassable(tile.x, tile.y, isFlying)) {
      continue;
    }

    for (const neighbour of getNeighbours(tile, isSeat ? target : null, isFlying)) {
      const neighbourIndex = toIndex(neighbour);

      if (!previousTiles.has(neighbourIndex)) {
        previousTiles.set(neighbourIndex, index);
      }
    }
  }

  const isReachable = targetIndex !== null && previousTiles.has(targetIndex);

  if (!isReachable && isSeat) {
    return null;
  }

  const path: Point[] = [];
  let index: number | null = isReachable ? targetIndex : findNearestTile(previousTiles.keys(), target);

  while (index !== null && index !== startIndex) {
    path.unshift(toPoint(index));
    index = previousTiles.get(index) ?? null;
  }

  return path;
}
