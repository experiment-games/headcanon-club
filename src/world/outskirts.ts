import { TILE_HALF_HEIGHT } from '../config';
import { getTileNumber } from '../random';
import type { GroundKind, Point, RoomShape, WildGround } from '../types';
import { getGround, hasTile, isWater } from './roomShapes';

// The land around a place outside. It continues what is at the edge of the place: grass becomes a meadow and then woods,
// water becomes a lake, and a path that reaches the edge goes on as a lane.

/** How far the land around a place is shown, in tiles. */
export const OUTSKIRTS_REACH = 17;

/** How far apart the points are between which the edge of the woods and the lake wander, in tiles. */
const PATCH_SIZE = 5;

const MEADOW_WIDTH = 2.2;
const BEACH_WIDTH = 1.6;

/** Above this number of its patch, a tile in the woods is part of a clearing. */
const CLEARING_LIMIT = 0.68;

/** How many columns of the screen something tall can cover on each side of its own. */
const COVERED_COLUMNS = 2;

export interface OuterTile extends Point {
  ground: WildGround;
  /** How far it is from the nearest tile of the place, in tiles. */
  distance: number;
  /**
   * How far below the place it is on the screen, in pixels. Anything taller would hide who is there. It is infinite
   * behind and next to the place.
   */
  clearance: number;
}

interface EdgeTile extends Point {
  ground: GroundKind;
}

/** How far the tiles of a place reach towards and away from the camera, for every column of the screen. */
interface Column {
  backDepth: number;
  frontDepth: number;
}

/** The tiles of a place that have something else next to them. */
function listEdgeTiles(shape: RoomShape): EdgeTile[] {
  const tiles: EdgeTile[] = [];

  for (let y = 0; y < shape.depth; y++) {
    for (let x = 0; x < shape.width; x++) {
      const isAtEdge = [-1, 0, 1].some((stepY) => [-1, 0, 1].some((stepX) => !hasTile(shape, x + stepX, y + stepY)));

      if (hasTile(shape, x, y) && isAtEdge) {
        tiles.push({ x, y, ground: getGround(shape, x, y) ?? 'grass' });
      }
    }
  }

  return tiles;
}

function findNearest(edgeTiles: EdgeTile[], x: number, y: number): { tile: EdgeTile; distance: number } {
  let nearest = edgeTiles[0];
  let shortest = Infinity;

  for (const tile of edgeTiles) {
    const distance = Math.hypot(tile.x - x, tile.y - y);

    if (distance < shortest) {
      nearest = tile;
      shortest = distance;
    }
  }

  return { tile: nearest, distance: shortest };
}

/** A number from 0 to 1 that changes slowly from tile to tile. */
function getPatchNumber(x: number, y: number, seed: number): number {
  const patchX = Math.floor(x / PATCH_SIZE);
  const patchY = Math.floor(y / PATCH_SIZE);
  const shareX = x / PATCH_SIZE - patchX;
  const shareY = y / PATCH_SIZE - patchY;
  const back = getTileNumber(patchX, patchY, seed) * (1 - shareX) + getTileNumber(patchX + 1, patchY, seed) * shareX;
  const front =
    getTileNumber(patchX, patchY + 1, seed) * (1 - shareX) + getTileNumber(patchX + 1, patchY + 1, seed) * shareX;

  return back * (1 - shareY) + front * shareY;
}

function chooseGround(water: 'water' | 'sea', edge: EdgeTile, distance: number, x: number, y: number): WildGround {
  const wander = getPatchNumber(x, y, 1) * 2;

  // A path only goes on straight ahead, and not around a corner of the place.
  const isAhead = edge.x === x || edge.y === y;

  if (isWater(edge.ground) || edge.ground === 'jetty') {
    return water;
  }

  if (edge.ground === 'sand') {
    return distance < BEACH_WIDTH + wander ? 'sand' : water;
  }

  if (edge.ground === 'path' && isAhead) {
    return 'lane';
  }

  return distance < MEADOW_WIDTH + wander || getPatchNumber(x, y, 2) > CLEARING_LIMIT ? 'meadow' : 'woods';
}

function listColumns(shape: RoomShape): Map<number, Column> {
  const columns = new Map<number, Column>();

  for (let y = 0; y < shape.depth; y++) {
    for (let x = 0; x < shape.width; x++) {
      if (hasTile(shape, x, y)) {
        const column = columns.get(x - y) ?? { backDepth: Infinity, frontDepth: -Infinity };
        column.backDepth = Math.min(column.backDepth, x + y);
        column.frontDepth = Math.max(column.frontDepth, x + y);
        columns.set(x - y, column);
      }
    }
  }

  return columns;
}

function getClearance(columns: Map<number, Column>, x: number, y: number): number {
  let clearance = Infinity;

  for (let i = -COVERED_COLUMNS; i <= COVERED_COLUMNS; i++) {
    const column = columns.get(x - y + i);

    if (column && column.backDepth < x + y) {
      clearance = Math.min(clearance, Math.max(0, x + y - column.frontDepth) * TILE_HALF_HEIGHT);
    }
  }

  return clearance;
}

function createOutskirts(shape: RoomShape): OuterTile[] {
  const edgeTiles = listEdgeTiles(shape);
  const columns = listColumns(shape);
  const water = edgeTiles.some(({ ground }) => ground === 'sea') ? 'sea' : 'water';
  const tiles: OuterTile[] = [];

  for (let y = -OUTSKIRTS_REACH; y < shape.depth + OUTSKIRTS_REACH; y++) {
    for (let x = -OUTSKIRTS_REACH; x < shape.width + OUTSKIRTS_REACH; x++) {
      if (hasTile(shape, x, y)) {
        continue;
      }

      const { tile, distance } = findNearest(edgeTiles, x, y);

      if (distance <= OUTSKIRTS_REACH) {
        const ground = chooseGround(water, tile, distance, x, y);
        tiles.push({ x, y, ground, distance, clearance: getClearance(columns, x, y) });
      }
    }
  }

  return tiles;
}

const outskirts = new Map<string, OuterTile[]>();

/** The tiles around a place outside, from the back to the front of each row. */
export function getOutskirts(shape: RoomShape): OuterTile[] {
  let tiles = outskirts.get(shape.id);

  if (!tiles) {
    tiles = createOutskirts(shape);
    outskirts.set(shape.id, tiles);
  }

  return tiles;
}
