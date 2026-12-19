import type { Point, RoomShape, WallPlane, WallSpan } from '../types';

interface ShapeDefinition {
  name: string;
  door: Point;
  tiles: string[];
}

function createRectangle(width: number, depth: number): string[] {
  return new Array<string>(depth).fill('#'.repeat(width));
}

// The x axis goes to the right and the y axis down. On the screen, the top left corner is at the back.
// Only leave out tiles at the back or the front. Further walls would hide the floor behind them.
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
};

function isFloor(tiles: string[], x: number, y: number): boolean {
  return tiles[y]?.[x] === '#';
}

export function isInsideShape({ tiles }: RoomShape, x: number, y: number): boolean {
  return isFloor(tiles, x, y);
}

/** Where a wall is on the screen from left to right: x - y, in tiles. */
export function getWallColumns({ side, position, start, end }: WallSpan): { left: number; right: number } {
  return side === 'left'
    ? { left: position - end, right: position - start }
    : { left: start - position, right: end - position };
}

/** Joins neighbouring tiles along one line into walls. */
function listSpans(plane: WallPlane, length: number, hasWall: (distance: number) => boolean): WallSpan[] {
  const spans: WallSpan[] = [];

  for (let i = 0; i < length; i++) {
    const previousSpan = spans.at(-1);

    if (hasWall(i) && previousSpan?.end === i) {
      previousSpan.end++;
    } else if (hasWall(i)) {
      spans.push({ ...plane, start: i, end: i + 1 });
    }
  }

  return spans;
}

/** There is a wall wherever the floor ends at the back. */
function listWalls(tiles: string[], width: number, depth: number): WallSpan[] {
  const walls: WallSpan[] = [];

  for (let x = 0; x < width; x++) {
    const hasWall = (y: number) => isFloor(tiles, x, y) && !isFloor(tiles, x - 1, y);
    walls.push(...listSpans({ side: 'left', position: x }, depth, hasWall));
  }

  for (let y = 0; y < depth; y++) {
    const hasWall = (x: number) => isFloor(tiles, x, y) && !isFloor(tiles, x, y - 1);
    walls.push(...listSpans({ side: 'right', position: y }, width, hasWall));
  }

  return walls.sort((first, second) => getWallColumns(first).left - getWallColumns(second).left);
}

function createShape(id: string, { name, door, tiles }: ShapeDefinition): RoomShape {
  const width = tiles[0].length;
  const depth = tiles.length;

  return { id, name, door, tiles, width, depth, walls: listWalls(tiles, width, depth) };
}

/** Larger than anything that players can make, so it is not in their list of shapes. */
export const STADIUM_SHAPE = createShape('stadium', {
  name: 'Stadium',
  door: { x: 0, y: 6 },
  tiles: createRectangle(56, 9),
});

/** Every shape that players can choose for a room. Ids are in saved games, so don't rename them. */
export const ROOM_SHAPES: Record<string, RoomShape> = Object.fromEntries(
  Object.entries(SHAPE_DEFINITIONS).map(([id, definition]) => [id, createShape(id, definition)]),
);
