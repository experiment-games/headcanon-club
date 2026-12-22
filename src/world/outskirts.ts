import { TILE_HALF_HEIGHT } from '../config';
import { getTileNumber } from '../random';
import type { GroundKind, Point, RoomShape, TileFloor, WildGround } from '../types';
import { getGround, getHeightOn, hasTile, isWater } from './roomShapes';

// The land around a place outside. It continues what is at the edge of the place: grass becomes a meadow and then woods,
// water becomes a lake, and a path that reaches the edge goes on as a lane. A place on
// top of a tower has the city around it, far below, and its roads go on over bridges. A quay stands in the dark water of
// the storm drains.

/** How far the land around a place is shown, in tiles. */
export const OUTSKIRTS_REACH = 17;

/** How far apart the points are between which the edge of the woods and the lake wander, in tiles. */
const PATCH_SIZE = 5;

const MEADOW_WIDTH = 2.2;
const BEACH_WIDTH = 1.6;

/** How far below the top of a tower the city is, in pixels. Its buildings are small because they are so far away. */
const CITY_DROP = 150;

/** How far below a quay the water of the storm drains is, in pixels. */
const QUAY_DROP = 11;

/** Above this number of its patch, a tile in the woods is part of a clearing. */
const CLEARING_LIMIT = 0.68;

/** How many columns of the screen something tall can cover on each side of its own. */
const COVERED_COLUMNS = 2;

export interface OuterTile extends Point {
  ground: WildGround;
  floor: TileFloor;
  /** How far it is from the nearest tile of the place, in tiles. */
  distance: number;
  /**
   * How far below the place it is on the screen, in pixels. Anything taller would hide who is there. It is infinite
   * behind and next to the place.
   */
  clearance: number;
  /** The road that goes over this tile on a bridge, as the tile where it leaves the place. */
  bridgeFrom?: Point;
}

interface EdgeTile extends Point {
  ground: GroundKind;
}

/** How far the tiles of a place reach, for every column of the screen. */
interface Column {
  /** The x + y of the tile at the back. */
  backDepth: number;
  /** How far down the screen the tile at the front is, in pixels. */
  bottom: number;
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

/** Whether a kind of ground is on top of a tower, instead of on the land. */
export function isHighUp(ground: GroundKind | null): boolean {
  return ground === 'road' || ground === 'pavement';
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

  if (edge.ground === 'quay') {
    return 'canal';
  }

  if (isHighUp(edge.ground)) {
    return 'city';
  }

  return distance < MEADOW_WIDTH + wander || getPatchNumber(x, y, 2) > CLEARING_LIMIT ? 'meadow' : 'woods';
}

function getDistanceDown(x: number, y: number, height: number): number {
  return (x + y) * TILE_HALF_HEIGHT - height;
}

function listColumns(shape: RoomShape): Map<number, Column> {
  const columns = new Map<number, Column>();

  for (let y = 0; y < shape.depth; y++) {
    for (let x = 0; x < shape.width; x++) {
      if (hasTile(shape, x, y)) {
        const column = columns.get(x - y) ?? { backDepth: Infinity, bottom: -Infinity };
        column.backDepth = Math.min(column.backDepth, x + y);
        column.bottom = Math.max(column.bottom, getDistanceDown(x, y, shape.floors[y][x].height));
        columns.set(x - y, column);
      }
    }
  }

  return columns;
}

function getClearance(columns: Map<number, Column>, x: number, y: number, height: number): number {
  let clearance = Infinity;

  for (let i = -COVERED_COLUMNS; i <= COVERED_COLUMNS; i++) {
    const column = columns.get(x - y + i);

    if (column && column.backDepth < x + y) {
      clearance = Math.min(clearance, Math.max(0, getDistanceDown(x, y, height) - column.bottom));
    }
  }

  return clearance;
}

/** The land goes on as high as the nearest edge of the place, also next to a slope. Water is equally high everywhere. */
function createFloor(shape: RoomShape, edge: Point, waterHeight: number | null, { x, y }: Point): TileFloor {
  if (waterHeight !== null) {
    return { height: waterHeight, slopeX: 0, slopeY: 0 };
  }

  const limit = (value: number, start: number) => Math.max(start, Math.min(start + 1, value));
  const getHeight = (cornerX: number, cornerY: number) =>
    getHeightOn(shape, edge, limit(cornerX, edge.x), limit(cornerY, edge.y));
  const height = getHeight(x, y);

  return { height, slopeX: getHeight(x + 1, y) - height, slopeY: getHeight(x, y + 1) - height };
}

function createOutskirts(shape: RoomShape): OuterTile[] {
  const edgeTiles = listEdgeTiles(shape);
  const columns = listColumns(shape);
  const water = edgeTiles.some(({ ground }) => ground === 'sea') ? 'sea' : 'water';
  const waterTile = edgeTiles.find(({ ground }) => isWater(ground));
  const waterHeight = waterTile ? shape.floors[waterTile.y][waterTile.x].height : null;
  const tiles: OuterTile[] = [];

  for (let y = -OUTSKIRTS_REACH; y < shape.depth + OUTSKIRTS_REACH; y++) {
    for (let x = -OUTSKIRTS_REACH; x < shape.width + OUTSKIRTS_REACH; x++) {
      if (hasTile(shape, x, y)) {
        continue;
      }

      const { tile, distance } = findNearest(edgeTiles, x, y);

      if (distance <= OUTSKIRTS_REACH) {
        const ground = chooseGround(water, tile, distance, x, y);
        const floor = createFloor(shape, tile, isWater(ground) ? waterHeight : null, { x, y });

        const drop = ground === 'city' ? CITY_DROP : ground === 'canal' ? QUAY_DROP : 0;

        if (drop) {
          Object.assign(floor, { height: floor.height - drop, slopeX: 0, slopeY: 0 });
        }

        const isUnderBridge = tile.ground === 'road' && (tile.x === x || tile.y === y);
        tiles.push({
          x,
          y,
          ground,
          floor,
          distance,
          clearance: getClearance(columns, x, y, floor.height),
          ...(isUnderBridge && { bridgeFrom: { x: tile.x, y: tile.y } }),
        });
      }
    }
  }

  return tiles;
}

const outskirts = new WeakMap<RoomShape, OuterTile[]>();

/** The same tiles, by their place. */
const outerTiles = new WeakMap<RoomShape, Map<string, OuterTile>>();

/** The tiles around a place outside, from the back to the front of each row. */
export function getOutskirts(shape: RoomShape): OuterTile[] {
  let tiles = outskirts.get(shape);

  if (!tiles) {
    tiles = createOutskirts(shape);
    outskirts.set(shape, tiles);
  }

  return tiles;
}

/** The tile at a place in the land around a place outside, if that reaches so far. */
export function findOuterTile(shape: RoomShape, x: number, y: number): OuterTile | undefined {
  let tiles = outerTiles.get(shape);

  if (!tiles) {
    tiles = new Map(getOutskirts(shape).map((tile) => [`${tile.x},${tile.y}`, tile]));
    outerTiles.set(shape, tiles);
  }

  return tiles.get(`${x},${y}`);
}

/** Whether a place is on top of a tower, with the city below it. */
export function isAboveCity(shape: RoomShape): boolean {
  return getOutskirts(shape).some(({ ground }) => ground === 'city');
}
