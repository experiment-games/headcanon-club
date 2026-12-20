import { LEVEL_HEIGHT } from '../config';
import { CATALOGUE } from '../furniture/catalogue';
import { getCoveredTiles } from '../furniture/geometry';
import type { Placement, Point, RoomShape } from '../types';
import type { GuestStart, PlaceData } from '../world/places';
import { createShape, getGround, getHeightOn, hasTile, isWater } from '../world/roomShapes';

// Changes the ground of a public room. Nothing here changes what it gets: every change returns new data, or the reason why
// it can't be done.

export const NOTHING = '.';

/** Steps that go down along x, and along y. */
export type StepLetter = '>' | 'v';

const HIGHEST_LEVEL = 9;

/** The largest place that fits on the canvas, in tiles. */
const LARGEST_SIZE = 96;

const IN_FRONT: Point[] = [
  { x: 1, y: 0 },
  { x: 0, y: 1 },
];
const BEHIND: Point[] = [
  { x: -1, y: 0 },
  { x: 0, y: -1 },
];

export type Change =
  | {
      data: PlaceData;
      /** How far everything moved, because the place got larger or smaller at the back. */
      shift: Point;
    }
  | { refusal: string };

const NO_SHIFT: Point = { x: 0, y: 0 };

function toGrid(rows: string[]): string[][] {
  return rows.map((row) => [...row]);
}

function toRows(grid: string[][]): string[] {
  return grid.map((row) => row.join(''));
}

function isLevel(letter: string | undefined): letter is string {
  return letter !== undefined && /^\d$/.test(letter);
}

function move({ x, y }: Point, shift: Point): Point {
  return { x: x + shift.x, y: y + shift.y };
}

/** Copies the part of a grid that starts at a point, which can be outside it. What is added looks like the nearest edge. */
function cutOut(rows: string[], { x, y }: Point, width: number, depth: number, filling?: string): string[] {
  const clamp = (value: number, length: number) => Math.max(0, Math.min(length - 1, value));

  return Array.from({ length: depth }, (_row, i) =>
    Array.from({ length: width }, (_letter, j) => {
      const letter = rows[y + i]?.[x + j];

      return letter ?? filling ?? rows[clamp(y + i, rows.length)][clamp(x + j, rows[0].length)];
    }).join(''),
  );
}

/** Makes the place start at another tile, with another size. Everything stays where it is on the ground. */
function resize(data: PlaceData, start: Point, width: number, depth: number): Change {
  const moveAll = <Piece extends Placement | GuestStart>(pieces: Piece[]): Piece[] =>
    pieces.map(([name, x, y, ...rest]) => [name, x - start.x, y - start.y, ...rest] as Piece);

  return {
    shift: { x: 0 - start.x, y: 0 - start.y },
    data: {
      ...data,
      door: [data.door[0] - start.x, data.door[1] - start.y],
      tiles: cutOut(data.tiles, start, width, depth, NOTHING),
      levels: cleanSlopes(cutOut(data.levels, start, width, depth)),
      landmarks: moveAll(data.landmarks),
      guests: moveAll(data.guests),
      furniture: moveAll(data.furniture),
      wires: data.wires.map(([[fromX, fromY], [toX, toY]]) => [
        [fromX - start.x, fromY - start.y],
        [toX - start.x, toY - start.y],
      ]),
    },
  };
}

/** Makes a place larger if these tiles are outside it. */
function growToFit(data: PlaceData, tiles: Point[]): Change {
  const columns = tiles.map(({ x }) => x);
  const rows = tiles.map(({ y }) => y);
  const start = { x: Math.min(0, ...columns), y: Math.min(0, ...rows) };
  const width = Math.max(data.tiles[0].length, ...columns.map((x) => x + 1)) - start.x;
  const depth = Math.max(data.tiles.length, ...rows.map((y) => y + 1)) - start.y;

  return Math.max(width, depth) > LARGEST_SIZE
    ? { refusal: `A place can be ${LARGEST_SIZE} tiles long at most` }
    : resize(data, start, width, depth);
}

/** Everywhere that something is, besides the ground. */
function listUsedTiles({ door, guests, furniture }: PlaceData): Point[] {
  return [
    { x: door[0], y: door[1] },
    ...guests.map(([, x, y]) => ({ x, y })),
    ...furniture.flatMap(([type, x, y, rotation]) =>
      CATALOGUE[type].isOnWall
        ? [{ x: Math.floor(x), y: Math.floor(y) }]
        : getCoveredTiles(CATALOGUE[type], x, y, rotation),
    ),
  ];
}

/** Removes rows and columns at the edges that have nothing in them. */
function trim(data: PlaceData): Change {
  const tiles = data.tiles.flatMap((row, y) =>
    [...row].flatMap((letter, x): Point[] => (letter === NOTHING ? [] : [{ x, y }])),
  );
  const used = [...tiles, ...listUsedTiles(data)];
  const columns = used.map(({ x }) => x);
  const rows = used.map(({ y }) => y);
  const start = { x: Math.min(...columns), y: Math.min(...rows) };

  return resize(data, start, Math.max(...columns) - start.x + 1, Math.max(...rows) - start.y + 1);
}

/** Replaces steps that don't go down from one level to another any more, because the ground around them changed. */
function cleanSlopes(levels: string[]): string[] {
  const grid = toGrid(levels);
  const depth = grid.length;
  const width = grid[0].length;

  const cleanLine = (
    letter: StepLetter,
    length: number,
    get: (i: number) => string,
    set: (i: number, to: string) => void,
  ) => {
    for (let start = 0; start < length; start++) {
      if (get(start) !== letter) {
        continue;
      }

      let end = start;

      while (end + 1 < length && get(end + 1) === letter) {
        end++;
      }

      const before = start > 0 ? get(start - 1) : undefined;
      const after = end + 1 < length ? get(end + 1) : undefined;

      if (!isLevel(before) || !isLevel(after) || before <= after) {
        const level = [after, before].find(isLevel) ?? '0';

        for (let i = start; i <= end; i++) {
          set(i, level);
        }
      }

      start = end;
    }
  };

  for (let y = 0; y < depth; y++) {
    cleanLine(
      '>',
      width,
      (i) => grid[y][i],
      (i, to) => (grid[y][i] = to),
    );
  }

  for (let x = 0; x < width; x++) {
    cleanLine(
      'v',
      depth,
      (i) => grid[i][x],
      (i, to) => (grid[i][x] = to),
    );
  }

  const cleaned = toRows(grid);

  return cleaned.join() === levels.join() ? cleaned : cleanSlopes(cleaned);
}

/** The heights of a tile at both ends of the edge that it shares with the one next to it. */
function getEdgeHeights(shape: RoomShape, tile: Point, neighbour: Point): number[] {
  const x = Math.max(tile.x, neighbour.x);
  const y = Math.max(tile.y, neighbour.y);
  const end = tile.x === neighbour.x ? { x: x + 1, y } : { x, y: y + 1 };

  return [getHeightOn(shape, tile, x, y), getHeightOn(shape, tile, end.x, end.y)];
}

/** Finds out why the ground can't be like this. Null if it can. */
export function findTerrainProblem(shape: RoomShape): string | null {
  for (let y = 0; y < shape.depth; y++) {
    for (let x = 0; x < shape.width; x++) {
      for (const step of IN_FRONT) {
        const tile = { x, y };
        const front = move(tile, step);

        if (!hasTile(shape, x, y) || !hasTile(shape, front.x, front.y)) {
          continue;
        }

        const heights = getEdgeHeights(shape, tile, front);
        const frontHeights = getEdgeHeights(shape, front, tile);

        if (frontHeights.some((height, i) => height > heights[i])) {
          return 'The floor can only get lower towards the front, or it hides who is behind it';
        }

        const isLake = isWater(getGround(shape, x, y)) && isWater(getGround(shape, front.x, front.y));

        if (isLake && heights.some((height, i) => height !== frontHeights[i])) {
          return 'Water has to be equally high everywhere';
        }
      }
    }
  }

  return null;
}

/** Accepts a change if the ground can be like that. */
function check(data: PlaceData, shift: Point): Change {
  const problem = findTerrainProblem(createShape('check', data));

  return problem ? { refusal: problem } : { data, shift };
}

/** Whether a tile of the place exists, so that it has a height that matters. */
function isPartOf({ tiles }: PlaceData, { x, y }: Point): boolean {
  return (tiles[y]?.[x] ?? NOTHING) !== NOTHING;
}

/**
 * Gives tiles a level, and then everything behind or in front of them that would be wrong otherwise. Only tiles that are
 * lower change when raising, and only those that are higher when lowering. A lake goes up or down as a whole.
 */
function spreadLevel(data: PlaceData, tiles: Point[], level: number, direction: 'raise' | 'lower'): string[] {
  const shape = createShape('spread', data);
  const height = level * LEVEL_HEIGHT;
  const grid = toGrid(data.levels);
  const steps = direction === 'raise' ? BEHIND : IN_FRONT;
  const seen = new Set<string>();
  const queue = tiles.filter((tile) => isPartOf(data, tile));

  const isWaterAt = ({ x, y }: Point) => isWater(getGround(shape, x, y));
  const isWrong = (heights: number[]) =>
    heights.some((other) => (direction === 'raise' ? other < height : other > height));

  for (const tile of queue) {
    const key = `${tile.x},${tile.y}`;

    if (seen.has(key)) {
      continue;
    }

    seen.add(key);
    grid[tile.y][tile.x] = String(level);

    const isLake = isWaterAt(tile);

    for (const step of [...BEHIND, ...IN_FRONT]) {
      const next = move(tile, step);
      const comesAlong = steps.includes(step) || (isLake && isWaterAt(next));

      if (comesAlong && isPartOf(data, next) && isWrong(getEdgeHeights(shape, next, tile))) {
        queue.push(next);
      }
    }
  }

  return cleanSlopes(toRows(grid));
}

function getHighestLevel(levels: string[]): number {
  return Math.max(0, ...levels.flatMap((row) => [...row].filter(isLevel).map(Number)));
}

/** The level of a tile. On steps, this is the one that they go down to. */
export function getLevelAt({ levels }: Pick<PlaceData, 'levels'>, { x, y }: Point): number {
  const letter = levels[y]?.[x];

  if (letter === '>') {
    return getLevelAt({ levels }, { x: x + 1, y });
  }

  if (letter === 'v') {
    return getLevelAt({ levels }, { x, y: y + 1 });
  }

  return Number(letter ?? 0);
}

/** Puts tiles at a level. Below the lowest one, everything else goes up instead. */
export function setLevel(data: PlaceData, tiles: Point[], level: number): Change {
  if (level < 0) {
    const raised = data.levels.map((row) => row.replace(/\d/g, (letter) => String(Number(letter) + 1)));

    return getHighestLevel(data.levels) === HIGHEST_LEVEL
      ? { refusal: 'The place is as high as it can be' }
      : setLevel({ ...data, levels: raised }, tiles, level + 1);
  }

  if (level > HIGHEST_LEVEL) {
    return { refusal: 'This is as high as it can be' };
  }

  const isLower = (tile: Point) => getLevelAt(data, tile) < level || !isLevel(data.levels[tile.y]?.[tile.x]);
  const isHigher = (tile: Point) => getLevelAt(data, tile) > level;
  const raised = { ...data, levels: spreadLevel(data, tiles.filter(isLower), level, 'raise') };
  const lowered = { ...raised, levels: spreadLevel(raised, tiles.filter(isHigher), level, 'lower') };

  return check(lowered, NO_SHIFT);
}

/** A level for a tile that was empty, between that of what is behind it and in front of it. */
function chooseLevel(shape: RoomShape, data: PlaceData, tile: Point): string {
  const getLevels = (steps: Point[], choose: (...values: number[]) => number) =>
    steps
      .map((step) => move(tile, step))
      .filter((neighbour) => hasTile(shape, neighbour.x, neighbour.y))
      .map((neighbour) => choose(...getEdgeHeights(shape, neighbour, tile)));

  const limit = Math.min(Infinity, ...getLevels(BEHIND, Math.min));
  const minimum = Math.max(0, ...getLevels(IN_FRONT, Math.max));
  const height = Math.max(minimum, Math.min(limit, getLevelAt(data, tile) * LEVEL_HEIGHT));

  return String(Math.round(height / LEVEL_HEIGHT));
}

/** Paints tiles with a kind of ground, by its letter, or removes them. The place gets larger or smaller if needed. */
export function paintGround(data: PlaceData, tiles: Point[], letter: string): Change {
  const grown = letter === NOTHING ? { data, shift: NO_SHIFT } : growToFit(data, tiles);

  if ('refusal' in grown) {
    return grown;
  }

  const grid = toGrid(grown.data.tiles);
  let current = grown.data;

  for (const { x, y } of tiles.map((tile) => move(tile, grown.shift))) {
    if (grid[y]?.[x] === undefined || grid[y][x] === letter) {
      continue;
    }

    const levels = toGrid(current.levels);

    if (grid[y][x] === NOTHING) {
      levels[y][x] = chooseLevel(createShape('paint', current), current, { x, y });
    } else if ((letter === '~' || letter === 'w') && !isLevel(levels[y][x])) {
      levels[y][x] = String(getLevelAt(current, { x, y }));
    }

    grid[y][x] = letter;
    current = { ...current, tiles: toRows(grid), levels: cleanSlopes(toRows(levels)) };
  }

  if (!current.tiles.some((row) => /[^.]/.test(row))) {
    return { refusal: 'Something has to be left' };
  }

  if (letter !== NOTHING) {
    return check(current, grown.shift);
  }

  const trimmed = trim(current);

  return 'refusal' in trimmed ? trimmed : check(trimmed.data, trimmed.shift);
}

/** Makes steps of tiles. On grass and sand, they are a slope. */
export function makeSteps(data: PlaceData, tiles: Point[], letter: StepLetter): Change {
  const shape = createShape('steps', data);
  const isWet = tiles.some(({ x, y }) => isWater(getGround(shape, x, y)));
  const grid = toGrid(data.levels);

  for (const { x, y } of tiles.filter((tile) => isPartOf(data, tile))) {
    grid[y][x] = letter;
  }

  const levels = toRows(grid);

  if (isWet) {
    return { refusal: 'Water has to be equally high everywhere' };
  }

  if (cleanSlopes(levels).join() !== levels.join()) {
    return { refusal: 'Steps need higher floor before them, and lower floor after them' };
  }

  const change = check({ ...data, levels }, NO_SHIFT);

  return 'refusal' in change
    ? { refusal: 'Steps need a wall or higher floor on their back side, and nothing higher in front of them' }
    : change;
}

/** The tiles of a square brush around a tile. */
export function listBrushTiles({ x, y }: Point, size: number): Point[] {
  const start = Math.floor((size - 1) / 2);

  return Array.from({ length: size * size }, (_value, i) => ({
    x: x - start + (i % size),
    y: y - start + Math.floor(i / size),
  }));
}
