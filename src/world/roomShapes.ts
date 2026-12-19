import { LEVEL_HEIGHT, WALL_HEIGHT } from '../config';
import type { GroundKind, Point, RoomShape, TileFloor, Wall, WallPlane, WallSpan, WildGround } from '../types';

interface ShapeDefinition {
  name: string;
  door: Point;
  tiles: string[];
  /**
   * How high the floor is, with a digit for the level of every tile. Tiles with > go down along x, and those with v along
   * y. Together they go from the level before them to the one after them. Without this, the floor is flat.
   */
  levels?: string[];
  isOutdoors?: boolean;
  isAlwaysSummer?: boolean;
}

/** What the ground of a place outside is made of, by its letter. */
const GROUND_LETTERS: Record<string, GroundKind> = {
  ',': 'grass',
  '=': 'path',
  o: 'plaza',
  _: 'sand',
  '~': 'water',
  w: 'sea',
  '-': 'jetty',
};

function createRectangle(width: number, depth: number): string[] {
  return new Array<string>(depth).fill('#'.repeat(width));
}

// The x axis goes to the right and the y axis down. On the screen, the top left corner is at the back.
// Only leave out tiles at the back or the front. Further walls would hide the floor behind them. In the same way, the floor
// may only get lower towards the front, so along x and along y. A higher floor would hide who is behind it.
const SHAPE_DEFINITIONS: Record<string, ShapeDefinition> = {
  small: { name: 'Small', door: { x: 0, y: 3 }, tiles: createRectangle(7, 7) },
  big: { name: 'Big', door: { x: 0, y: 5 }, tiles: createRectangle(11, 10) },
  long: { name: 'Long', door: { x: 0, y: 2 }, tiles: createRectangle(14, 6) },

  corner: {
    name: 'Corner',
    door: { x: 0, y: 5 },
    tiles: [
      '###########',
      '###########',
      '###########',
      '###########',
      '###########',
      '###########',
      '######.....',
      '######.....',
      '######.....',
      '######.....',
      '######.....',
    ],
  },

  nook: {
    name: 'Nook',
    door: { x: 0, y: 7 },
    tiles: [
      '....#######',
      '....#######',
      '....#######',
      '....#######',
      '###########',
      '###########',
      '###########',
      '###########',
      '###########',
      '###########',
      '###########',
    ],
  },

  zigzag: {
    name: 'Zigzag',
    door: { x: 0, y: 8 },
    tiles: [
      '.....#######',
      '.....#######',
      '.....#######',
      '.....#######',
      '.....#######',
      '############',
      '############',
      '#######.....',
      '#######.....',
      '#######.....',
      '#######.....',
      '#######.....',
    ],
  },

  stage: {
    name: 'Stage',
    door: { x: 0, y: 7 },
    tiles: createRectangle(10, 9),
    levels: [
      '2222222222',
      '2222222222',
      '2222222222',
      'vv00000000',
      'vv00000000',
      '0000000000',
      '0000000000',
      '0000000000',
      '0000000000',
    ],
  },

  sunken: {
    name: 'Sunken',
    door: { x: 0, y: 5 },
    tiles: createRectangle(10, 9),
    levels: [
      '2222222222',
      '2222222222',
      '2222222222',
      '222>>00000',
      '222>>00000',
      '2220000000',
      '2220000000',
      '2220000000',
      '2220000000',
    ],
  },

  terraces: {
    name: 'Terraces',
    door: { x: 0, y: 4 },
    tiles: createRectangle(12, 7),
    levels: [
      '2222>111>000',
      '2222>111>000',
      '2222>111>000',
      '222211110000',
      '222211110000',
      '222211110000',
      '222211110000',
    ],
  },

  balcony: {
    name: 'Balcony',
    door: { x: 0, y: 2 },
    tiles: createRectangle(9, 10),
    levels: [
      '222>>0000',
      '222>>0000',
      '222000000',
      '222000000',
      '000000000',
      '000000000',
      '000000000',
      '000000000',
      '000000000',
      '000000000',
    ],
  },
};

function isFloor(tiles: string[], x: number, y: number): boolean {
  return tiles[y]?.[x] === '#';
}

/** Whether there is anything at all on this tile, which can also be water. */
export function hasTile({ tiles }: RoomShape, x: number, y: number): boolean {
  return (tiles[y]?.[x] ?? '.') !== '.';
}

/** What a tile outside is made of. Null for the floor of a room, and where there is nothing. */
export function getGround({ tiles }: RoomShape, x: number, y: number): GroundKind | null {
  return GROUND_LETTERS[tiles[y]?.[x]] ?? null;
}

/** How high a point is that is on a tile, or on its edge. */
export function getHeightOn({ floors }: RoomShape, tile: Point, x: number, y: number): number {
  const floor = floors[tile.y]?.[tile.x];

  return floor ? floor.height + (x - tile.x) * floor.slopeX + (y - tile.y) * floor.slopeY : 0;
}

/** How high the floor is at a point, in pixels. It is 0 outside the shape. */
export function getFloorHeight(shape: RoomShape, x: number, y: number): number {
  return getHeightOn(shape, { x: Math.floor(x), y: Math.floor(y) }, x, y);
}

/** Whether all these tiles are equally high, without any steps or slopes. */
export function isEvenFloor({ floors }: RoomShape, tiles: Point[]): boolean {
  const heights = tiles.map(({ x, y }) => {
    const { height, slopeX, slopeY } = floors[y][x];

    return slopeX || slopeY ? NaN : height;
  });

  return heights.every((height) => height === heights[0]);
}

/** Whether someone can step from a tile to the one next to it. The edge between them has to be as high on both sides. */
export function isStepLevel(shape: RoomShape, first: Point, second: Point): boolean {
  const x = Math.max(first.x, second.x);
  const y = Math.max(first.y, second.y);
  const end = first.x === second.x ? { x: x + 1, y } : { x, y: y + 1 };

  return [{ x, y }, end].every(
    (corner) => getHeightOn(shape, first, corner.x, corner.y) === getHeightOn(shape, second, corner.x, corner.y),
  );
}

/** Whether a kind of ground is water, where boats float and nobody can walk. */
export function isWater(ground: GroundKind | WildGround | null | undefined): boolean {
  return ground === 'water' || ground === 'sea';
}

/** Whether a tile is a place where someone can be. */
export function isInsideShape(shape: RoomShape, x: number, y: number): boolean {
  return hasTile(shape, x, y) && !isWater(getGround(shape, x, y));
}

/** Where a wall is on the screen from left to right: x - y, in tiles. */
export function getWallColumns({ side, position, start, end }: WallSpan): { left: number; right: number } {
  return side === 'left'
    ? { left: position - end, right: position - start }
    : { left: start - position, right: end - position };
}

/** The wall that is at a place along a plane, if there is one. */
export function findWall({ walls }: RoomShape, { side, position }: WallPlane, distance: number): Wall | undefined {
  return walls.find(
    (wall) => wall.side === side && wall.position === position && distance >= wall.start && distance < wall.end,
  );
}

/** How high a wall is, in pixels from its base. */
export function getWallHeight({ highestFloor }: RoomShape, { base }: Wall): number {
  return highestFloor + WALL_HEIGHT - base;
}

/** Joins neighbouring tiles along one line into walls. The base is null where there is no wall. */
function listSpans(plane: WallPlane, length: number, getBase: (distance: number) => number | null): Wall[] {
  const spans: Wall[] = [];

  for (let i = 0; i < length; i++) {
    const previousSpan = spans.at(-1);
    const base = getBase(i);

    if (base !== null && previousSpan?.end === i && previousSpan.base === base) {
      previousSpan.end++;
    } else if (base !== null) {
      spans.push({ ...plane, start: i, end: i + 1, base });
    }
  }

  return spans;
}

/** How high the steps that a tile is a part of start, or its floor if it has none. */
function getTopOfSteps(floors: TileFloor[][], x: number, y: number): number {
  const { height, slopeX, slopeY } = floors[y][x];

  if (slopeX && floors[y][x - 1]?.slopeX) {
    return getTopOfSteps(floors, x - 1, y);
  }

  return slopeY && floors[y - 1]?.[x].slopeY ? getTopOfSteps(floors, x, y - 1) : height;
}

/** There is a wall wherever the floor ends at the back. */
function listWalls(tiles: string[], floors: TileFloor[][], width: number, depth: number): Wall[] {
  const walls: Wall[] = [];

  for (let x = 0; x < width; x++) {
    const getBase = (y: number) =>
      isFloor(tiles, x, y) && !isFloor(tiles, x - 1, y) ? getTopOfSteps(floors, x, y) : null;
    walls.push(...listSpans({ side: 'left', position: x }, depth, getBase));
  }

  for (let y = 0; y < depth; y++) {
    const getBase = (x: number) =>
      isFloor(tiles, x, y) && !isFloor(tiles, x, y - 1) ? getTopOfSteps(floors, x, y) : null;
    walls.push(...listSpans({ side: 'right', position: y }, width, getBase));
  }

  return walls.sort((first, second) => getWallColumns(first).left - getWallColumns(second).left);
}

/** The height at the start of a sloping tile, and the slope, for a line of levels along its direction. */
function readSlope(line: string[], index: number): { height: number; slope: number } {
  let start = index;
  let end = index;

  while (line[start - 1] === line[index]) {
    start--;
  }

  while (line[end + 1] === line[index]) {
    end++;
  }

  const top = Number(line[start - 1]) * LEVEL_HEIGHT;
  const slope = (Number(line[end + 1]) * LEVEL_HEIGHT - top) / (end - start + 1);

  if (Number.isNaN(slope)) {
    throw new Error(`Steps need a level before and after them: ${line.join('')}`);
  }

  return { height: top + slope * (index - start), slope };
}

function createFloors(levels: string[]): TileFloor[][] {
  const rows = levels.map((row) => [...row]);

  return rows.map((row, y) =>
    row.map((level, x) => {
      if (level === '>') {
        const { height, slope } = readSlope(row, x);

        return { height, slopeX: slope, slopeY: 0 };
      }

      if (level === 'v') {
        const column = rows.map((otherRow) => otherRow[x]);
        const { height, slope } = readSlope(column, y);

        return { height, slopeX: 0, slopeY: slope };
      }

      return { height: Number(level) * LEVEL_HEIGHT, slopeX: 0, slopeY: 0 };
    }),
  );
}

export function createShape(
  id: string,
  { name, door, tiles, levels, isOutdoors = false, isAlwaysSummer = false }: ShapeDefinition,
): RoomShape {
  const width = tiles[0].length;
  const depth = tiles.length;
  const floors = createFloors(levels ?? new Array<string>(depth).fill('0'.repeat(width)));
  const highestFloor = Math.max(...floors.flat().map(({ height }) => height));
  const walls = isOutdoors ? [] : listWalls(tiles, floors, width, depth);

  return { id, name, door, tiles, floors, highestFloor, width, depth, walls, isOutdoors, isAlwaysSummer };
}

/** Every shape that players can choose for a room. Ids are in saved games, so don't rename them. */
export const ROOM_SHAPES: Record<string, RoomShape> = Object.fromEntries(
  Object.entries(SHAPE_DEFINITIONS).map(([id, definition]) => [id, createShape(id, definition)]),
);

/** The hall of the castle, which players can't choose: a library at the back, and round at the front like a tower. */
export const CASTLE_HALL_SHAPE = createShape('castleHall', {
  name: 'Castle hall',
  door: { x: 0, y: 9 },
  tiles: [
    '.....###############',
    '.....###############',
    '.....###############',
    '.....###############',
    '####################',
    '####################',
    '####################',
    '####################',
    '####################',
    '####################',
    '####################',
    '####################',
    '####################',
    '###################.',
    '##################..',
    '#################...',
  ],
});
