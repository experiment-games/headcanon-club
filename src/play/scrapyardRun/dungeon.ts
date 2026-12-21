import { CATALOGUE } from '../../furniture/catalogue';
import { getFootprint } from '../../furniture/geometry';
import type { Placement, Point, ShapeData } from '../../types';

// The map of a run through the scrapyard, which is new every time: a few chambers with robots, and an arena with the big
// robot at the end, joined by short corridors. The corridors go along x and y in turns, so that the way zigzags down
// the screen. A gate closes each corridor until the chamber before it is done. Every chamber has a track along
// its edge, where the robots that were fixed roll along without getting in the way. A wall of scrap stands around all
// of it. It is high at the back, and low wherever someone could be behind it.

/** How many spots a chamber is across, with its track, so that it fits on the screen of a phone. */
const CHAMBER_SIZE = 8;
const ARENA_SIZE = 10;
const CORRIDOR_LENGTH = 3;
const CORRIDOR_WIDTH = 3;

/** How many steps a robot starts at least from where the player comes into its chamber. */
const ROBOT_START_DISTANCE = 3;

/** How far around the big robot nothing stands, so that the player can get away from its stomps. */
const ARENA_REACH = 3;

const FENCE_COUNT = 1;
const CLUTTER_COUNT = 2;
const ARENA_CLUTTER_COUNT = 3;
const TRIES_PER_PIECE = 30;

/**
 * The letters of the ground: the floor of a chamber, its track and the corridors, the strip around them that the wall
 * stands on, and nothing in between.
 */
const FLOOR = 'm';
const TRACK = '=';
const WALL_STRIP = ',';
const NOTHING = '.';

/** How many spots are left free around the whole map, so that the wall fits on it. */
const MARGIN = 1;

/** How many pixels higher on the screen each next spot to the back is. */
const PIXELS_PER_STEP = 8;

/** How many columns of the screen a piece of wall covers on each side of its own. */
const COVERED_COLUMNS = 1;

/** How high a piece may be for its clearance: nothing behind it at all, something far behind it, or something close. */
type WallHeight = 'high' | 'middle' | 'low';

/** From how many pixels of clearance a piece of each height hides nobody further than their feet. */
const CLEARANCES: Record<WallHeight, number> = { high: 48, middle: 24, low: 0 };

/** A piece of scrap and its state, and how likely it is next to the others, as a share of their sum. */
type Choice = [type: string, state: number, weight: number];

/** What the wall is made of along its straight parts. Only what is low stands where someone could be behind it. */
const WALL_PIECES: Record<WallHeight, Choice[]> = {
  high: [
    ['scrapPanel', 0, 6],
    ['scrapPanel', 1, 5],
    ['scrapPanel', 2, 4],
    ['scrapPanel', 3, 4],
    ['tyreStack', 3, 2],
    ['crateStack', 3, 1],
  ],
  middle: [
    ['pipeRail', 0, 4],
    ['tyreStack', 2, 3],
    ['crateStack', 2, 3],
  ],
  low: [
    ['pipeRail', 0, 10],
    ['pipeRail', 1, 3],
    ['pipeRail', 2, 2],
    ['pipeRail', 3, 2],
    ['tyreStack', 0, 1],
    ['crateStack', 0, 1],
  ],
};

/** What stands on a corner of the wall, where the pieces of two directions meet. */
const CORNER_PIECES: Record<WallHeight, Choice[]> = {
  high: [
    ['tyreStack', 3, 3],
    ['crateStack', 3, 3],
    ['whirligig', 0, 2],
    ['bulbLamp', 0, 2],
  ],
  middle: [
    ['tyreStack', 2, 1],
    ['crateStack', 2, 1],
  ],
  low: [
    ['tyreStack', 0, 2],
    ['tyreStack', 1, 2],
    ['crateStack', 0, 1],
    ['crateStack', 1, 2],
  ],
};

/** The low things on the floor of a chamber, which robots and the player go around. */
const CLUTTER: Choice[] = [
  ['tyreStack', 0, 2],
  ['tyreStack', 1, 2],
  ['crateStack', 0, 1],
  ['crateStack', 1, 2],
  ['boulder', 0, 1],
];

/** The old fence of the yard is as long as this many pieces of wall. */
const FENCE_LENGTH = 3;

/** How often a stretch of high wall that is long enough is the old fence of the yard, from 0 to 1. */
const FENCE_CHANCE = 0.3;

/** What stands on the land behind the map, where it hides nothing. */
const LANDMARKS = ['giantCog', 'scrapHeap', 'bulbLamp', 'scrapHeap', 'giantCog'];

/** How far behind the wall a landmark stands at most, in spots. */
const LANDMARK_REACH = 5;

/** The spots around the back corner of a landmark that have no ground, so that the largest one fits. */
const LANDMARK_SPACE = [-1, 0, 1, 2, 3];

/** How many columns of the screen the largest landmark covers on each side of its own. */
const LANDMARK_COLUMNS = 4;

/** How far landmarks are apart at least, in spots. */
const LANDMARK_GAP = 7;

type Random = () => number;

/** A square part of the map. */
export interface Area {
  left: number;
  top: number;
  size: number;
}

export interface Chamber extends Area {
  isArena: boolean;
  /** Where the player comes in. */
  entrance: Point;
  robotStarts: Point[];
  /** What closes the corridor to the next chamber. Empty for the arena. */
  barricade: Placement[];
}

export interface Dungeon {
  shape: ShapeData;
  /** Everything that stands in it, also the barricades. */
  furniture: Placement[];
  chambers: Chamber[];
  /** Where the next run starts, once the big robot is happy. */
  exit: Point;
}

const keyOf = ({ x, y }: Point) => `${x},${y}`;

function pickWhole(random: Random, limit: number): number {
  return Math.floor(random() * limit);
}

function pickChoice(random: Random, choices: Choice[]): Choice {
  const weights = choices.map(([, , weight]) => weight);
  let left = random() * weights.reduce((sum, weight) => sum + weight, 0);

  for (const choice of choices) {
    left -= choice[2];

    if (left < 0) {
      return choice;
    }
  }

  return choices[0];
}

export function isInArea({ x, y }: Point, { left, top, size }: Area): boolean {
  return x >= left && y >= top && x < left + size && y < top + size;
}

/** Whether a spot is on the edge of an area, which is the track of a chamber. */
export function isOnEdge(spot: Point, { left, top, size }: Area): boolean {
  return (
    isInArea(spot, { left, top, size }) &&
    (spot.x === left || spot.y === top || spot.x === left + size - 1 || spot.y === top + size - 1)
  );
}

function getMiddle({ left, top, size }: Area): Point {
  return { x: left + Math.floor(size / 2), y: top + Math.floor(size / 2) };
}

function listCovered([type, x, y, rotation]: Placement): Point[] {
  const { width, depth } = getFootprint(CATALOGUE[type], rotation);
  const tiles: Point[] = [];

  for (let across = 0; across < width; across++) {
    for (let along = 0; along < depth; along++) {
      tiles.push({ x: x + across, y: y + along });
    }
  }

  return tiles;
}

/** Whether people and robots can be on a kind of ground. */
function isWalkable(letter: string | undefined): boolean {
  return letter === FLOOR || letter === TRACK;
}

/** Which spots nobody can stand on, as [y][x]: where there is no ground for it, or something stands. */
export function getTakenSpots(tiles: string[], furniture: Placement[]): boolean[][] {
  const grid = tiles.map((row) => [...row].map((letter) => !isWalkable(letter)));

  for (const { x, y } of furniture.flatMap(listCovered)) {
    if (grid[y]?.[x] === false) {
      grid[y][x] = true;
    }
  }

  return grid;
}

/** How many steps every free spot is from a start, in 8 directions like the player walks. Taken spots stay null. */
export function measureSteps(grid: boolean[][], start: Point): (number | null)[][] {
  const steps: (number | null)[][] = grid.map((row) => row.map(() => null));
  const isOpen = ({ x, y }: Point) => grid[y]?.[x] === false;

  if (!isOpen(start)) {
    return steps;
  }

  const queue: Point[] = [start];
  steps[start.y][start.x] = 0;

  for (const tile of queue) {
    for (let deltaY = -1; deltaY <= 1; deltaY++) {
      for (let deltaX = -1; deltaX <= 1; deltaX++) {
        const next = { x: tile.x + deltaX, y: tile.y + deltaY };
        // Nobody cuts a corner, which is how the player walks too.
        const cutsCorner = deltaX && deltaY && (!isOpen({ x: next.x, y: tile.y }) || !isOpen({ x: tile.x, y: next.y }));

        if (isOpen(next) && steps[next.y][next.x] === null && !cutsCorner) {
          steps[next.y][next.x] = steps[tile.y][tile.x]! + 1;
          queue.push(next);
        }
      }
    }
  }

  return steps;
}

/** Lays out the chambers, each next to the one before it along x or y in turns, with their middles in line. */
function layOutChambers(chamberCount: number): Area[] {
  const areas: Area[] = [{ left: 0, top: 0, size: CHAMBER_SIZE }];

  for (let i = 1; i <= chamberCount; i++) {
    const previous = areas[i - 1];
    const size = i === chamberCount ? ARENA_SIZE : CHAMBER_SIZE;
    const middle = getMiddle(previous);
    const isAlongX = i % 2 === 1;
    const across = (isAlongX ? middle.y : middle.x) - Math.floor(size / 2);
    const along = (isAlongX ? previous.left : previous.top) + previous.size + CORRIDOR_LENGTH;
    areas.push(isAlongX ? { left: along, top: across, size } : { left: across, top: along, size });
  }

  // Nothing may be at a negative spot, so the whole map moves if a larger area sticks out. The wall is around it.
  const shiftX = MARGIN - Math.min(...areas.map(({ left }) => left));
  const shiftY = MARGIN - Math.min(...areas.map(({ top }) => top));

  return areas.map(({ left, top, size }) => ({ left: left + shiftX, top: top + shiftY, size }));
}

interface Corridor {
  tiles: Point[];
  /** The spots of the corridor right next to the chamber before it, which the barricade closes. */
  mouth: Point[];
  /** Where it enters the next chamber. */
  end: Point;
}

/** A straight corridor from the middle of one chamber's side to the next chamber. */
function createCorridor(from: Area, to: Area): Corridor {
  const middle = getMiddle(from);
  const isAlongX = to.left >= from.left + from.size;
  const start = isAlongX ? from.left + from.size : from.top + from.size;
  const halfWidth = Math.floor(CORRIDOR_WIDTH / 2);
  const tiles: Point[] = [];

  for (let along = start; along < start + CORRIDOR_LENGTH; along++) {
    for (let across = -halfWidth; across <= halfWidth; across++) {
      tiles.push(isAlongX ? { x: along, y: middle.y + across } : { x: middle.x + across, y: along });
    }
  }

  const mouth = tiles.slice(0, CORRIDOR_WIDTH);
  const end = isAlongX ? { x: to.left, y: middle.y } : { x: middle.x, y: to.top };

  return { tiles, mouth, end };
}

/** Puts a strip of ground right around everything that can be walked on, for the wall. */
function addWallStrip(rows: string[][]): void {
  const isNextToWalkable = (x: number, y: number) =>
    [-1, 0, 1].some((stepY) => [-1, 0, 1].some((stepX) => isWalkable(rows[y + stepY]?.[x + stepX])));

  rows.forEach((row, y) =>
    row.forEach((letter, x) => {
      if (letter === NOTHING && isNextToWalkable(x, y)) {
        row[x] = WALL_STRIP;
      }
    }),
  );
}

function createTiles(areas: Area[], corridors: Corridor[]): string[] {
  const width = Math.max(...areas.map(({ left, size }) => left + size)) + MARGIN;
  const depth = Math.max(...areas.map(({ top, size }) => top + size)) + MARGIN;
  const rows = Array.from({ length: depth }, () => Array<string>(width).fill(NOTHING));

  for (const area of areas) {
    for (let y = area.top; y < area.top + area.size; y++) {
      for (let x = area.left; x < area.left + area.size; x++) {
        rows[y][x] = isOnEdge({ x, y }, area) ? TRACK : FLOOR;
      }
    }
  }

  for (const { x, y } of corridors.flatMap(({ tiles }) => tiles)) {
    rows[y][x] = TRACK;
  }

  addWallStrip(rows);

  return rows.map((row) => row.join(''));
}

/** Whether every spot that isn't taken can be reached from the entrance. */
function isOpen(tiles: string[], furniture: Placement[], entrance: Point): boolean {
  const grid = getTakenSpots(tiles, furniture);
  const steps = measureSteps(grid, entrance);

  return grid.every((row, y) => row.every((isTaken, x) => isTaken || steps[y][x] !== null));
}

/** Adds a piece inside an area if it fits there, keeps some spots free and leaves every free spot open. */
function tryToPlace(
  tiles: string[],
  furniture: Placement[],
  piece: Placement,
  isAllowed: (tile: Point) => boolean,
  entrance: Point,
): boolean {
  const taken = getTakenSpots(tiles, furniture);
  const fits = listCovered(piece).every((tile) => taken[tile.y]?.[tile.x] === false && isAllowed(tile));

  if (fits && isOpen(tiles, [...furniture, piece], entrance)) {
    furniture.push(piece);

    return true;
  }

  return false;
}

/** A spot of the floor of a chamber, which is inside its track. */
function pickFloorSpot(random: Random, { left, top, size }: Area): Point {
  return { x: left + 1 + pickWhole(random, size - 2), y: top + 1 + pickWhole(random, size - 2) };
}

/** Spots for robots in a chamber, as far apart as the chamber allows. */
function pickRobotStarts(random: Random, steps: (number | null)[][], area: Area, count: number): Point[] {
  const candidates: Point[] = [];

  steps.forEach((row, y) =>
    row.forEach((step, x) => {
      const spot = { x, y };

      if (step !== null && step >= ROBOT_START_DISTANCE && isInArea(spot, area) && !isOnEdge(spot, area)) {
        candidates.push(spot);
      }
    }),
  );

  const starts: Point[] = [];

  while (starts.length < count && candidates.length) {
    const distanceToOthers = ({ x, y }: Point) =>
      Math.min(Infinity, ...starts.map((start) => Math.hypot(start.x - x, start.y - y)));
    // Of a few random spots, the one that is furthest from the others
    const options = Array.from({ length: 6 }, () => candidates[pickWhole(random, candidates.length)]);
    const best = options.reduce((first, second) =>
      distanceToOthers(second) > distanceToOthers(first) ? second : first,
    );
    starts.push(best);
    candidates.splice(candidates.indexOf(best), 1);
  }

  return starts;
}

/** A gate across the mouth of a corridor, which is one piece. */
function createBarricade({ mouth }: Corridor): Placement[] {
  const [first, second] = mouth;

  return [['scrapGate', first.x, first.y, second.x > first.x ? 1 : 0]];
}

/**
 * How far below the nearest spot behind it a spot of the wall is on the screen, in pixels. Anything higher than that
 * would hide who is there. It is infinite where nobody can be behind it.
 */
function getClearance(tiles: string[], { x, y }: Point, coveredColumns = COVERED_COLUMNS): number {
  let clearance = Infinity;

  tiles.forEach((row, behindY) =>
    [...row].forEach((letter, behindX) => {
      const steps = x + y - behindX - behindY;
      const isInColumn = Math.abs(x - y - (behindX - behindY)) <= coveredColumns;

      if (isWalkable(letter) && isInColumn && steps > 0) {
        clearance = Math.min(clearance, steps * PIXELS_PER_STEP);
      }
    }),
  );

  return clearance;
}

function getWallHeight(clearance: number): WallHeight {
  return clearance >= CLEARANCES.high ? 'high' : clearance >= CLEARANCES.middle ? 'middle' : 'low';
}

/** A spot of the strip around the map, and what the wall is like there. */
interface WallSpot extends Point {
  clearance: number;
  height: WallHeight;
  /** Whether the wall goes along y here, or along x. Null on a corner. */
  isAlongY: boolean | null;
}

function listWallSpots(tiles: string[]): WallSpot[] {
  const spots: WallSpot[] = [];

  tiles.forEach((row, y) =>
    [...row].forEach((letter, x) => {
      if (letter !== WALL_STRIP) {
        return;
      }

      const isBesideX = isWalkable(tiles[y][x - 1]) || isWalkable(tiles[y][x + 1]);
      const isBesideY = isWalkable(tiles[y - 1]?.[x]) || isWalkable(tiles[y + 1]?.[x]);
      const clearance = getClearance(tiles, { x, y });
      spots.push({
        x,
        y,
        clearance,
        height: getWallHeight(clearance),
        isAlongY: isBesideX === isBesideY ? null : isBesideX,
      });
    }),
  );

  return spots;
}

/** The spots of a stretch of high wall that starts here and is as long as the old fence, if there is one. */
function findFenceStretch(spots: Map<string, WallSpot>, start: WallSpot, used: Set<string>): WallSpot[] | null {
  const stretch = Array.from({ length: FENCE_LENGTH }, (_value, i) =>
    spots.get(keyOf(start.isAlongY ? { x: start.x, y: start.y + i } : { x: start.x + i, y: start.y })),
  );
  const fits = stretch.every(
    (spot) => spot && !used.has(keyOf(spot)) && spot.clearance === Infinity && spot.isAlongY === start.isAlongY,
  );

  return fits ? (stretch as WallSpot[]) : null;
}

/**
 * Builds the wall around the map: a piece on every spot of its strip. The pieces are picked by how much they may hide,
 * so the wall is only high where nobody can be behind it.
 */
function buildWall(random: Random, tiles: string[]): Placement[] {
  const spots = listWallSpots(tiles);
  const spotsByKey = new Map(spots.map((spot) => [keyOf(spot), spot]));
  const used = new Set<string>();
  const wall: Placement[] = [];

  for (const spot of spots) {
    if (used.has(keyOf(spot))) {
      continue;
    }

    const stretch = spot.isAlongY === null ? null : findFenceStretch(spotsByKey, spot, used);

    if (stretch && random() < FENCE_CHANCE) {
      stretch.forEach((covered) => used.add(keyOf(covered)));
      // The fence looks to the inside of the map from both of the sides at the back.
      wall.push(['yardFence', spot.x, spot.y, spot.isAlongY ? 0 : 3]);

      continue;
    }

    const choices = spot.isAlongY === null ? CORNER_PIECES : WALL_PIECES;
    const [type, state] = pickChoice(random, choices[spot.height]);
    used.add(keyOf(spot));
    wall.push([type, spot.x, spot.y, spot.isAlongY === false ? 1 : 0, state]);
  }

  return wall;
}

/** Picks spots behind the map for large things. They stand apart, and where they hide nothing and nothing is. */
function placeLandmarks(random: Random, tiles: string[]): Placement[] {
  const hasGround = (x: number, y: number) => (tiles[y]?.[x] ?? NOTHING) !== NOTHING;
  const isFarFromGround = (x: number, y: number) =>
    !LANDMARK_SPACE.some((stepY) => LANDMARK_SPACE.some((stepX) => hasGround(x + stepX, y + stepY)));
  const candidates: Point[] = [];

  for (let y = -LANDMARK_REACH; y < tiles.length; y++) {
    for (let x = -LANDMARK_REACH; x < tiles[0].length; x++) {
      const isNearWall = hasGround(x + LANDMARK_REACH, y) || hasGround(x, y + LANDMARK_REACH);

      if (isNearWall && isFarFromGround(x, y) && getClearance(tiles, { x, y }, LANDMARK_COLUMNS) === Infinity) {
        candidates.push({ x, y });
      }
    }
  }

  const landmarks: Placement[] = [];

  for (const type of LANDMARKS) {
    const free = candidates.filter(({ x, y }) =>
      landmarks.every(([, otherX, otherY]) => Math.hypot(otherX - x, otherY - y) >= LANDMARK_GAP),
    );

    if (free.length) {
      const { x, y } = free[pickWhole(random, free.length)];
      landmarks.push([type, x, y, 0]);
    }
  }

  return landmarks;
}

/** Places what stands in a chamber: a heap of scrap in its back corner, which hides nothing, and low things on its floor. */
function furnishChamber(
  random: Random,
  tiles: string[],
  furniture: Placement[],
  area: Area,
  keepFree: Set<string>,
  door: Point,
): void {
  const isArena = area.size === ARENA_SIZE;
  const middle = getMiddle(area);
  const isAllowed = (tile: Point) =>
    isInArea(tile, area) &&
    !isOnEdge(tile, area) &&
    !keepFree.has(keyOf(tile)) &&
    !(isArena && Math.max(Math.abs(tile.x - middle.x), Math.abs(tile.y - middle.y)) <= ARENA_REACH);
  const place = (piece: Placement) => tryToPlace(tiles, furniture, piece, isAllowed, door);

  place(['scrapHeap', area.left + 1, area.top + 1, 0]);

  for (let placed = 0; placed < (isArena ? 0 : FENCE_COUNT); placed++) {
    for (let tries = 0; tries < TRIES_PER_PIECE; tries++) {
      const { x, y } = pickFloorSpot(random, area);

      if (place(['lowFence', x, y, pickWhole(random, 2)])) {
        break;
      }
    }
  }

  for (let placed = 0; placed < (isArena ? ARENA_CLUTTER_COUNT : CLUTTER_COUNT); placed++) {
    for (let tries = 0; tries < TRIES_PER_PIECE; tries++) {
      const { x, y } = pickFloorSpot(random, area);
      const [type, state] = pickChoice(random, CLUTTER);

      if (place([type, x, y, pickWhole(random, 4), state])) {
        break;
      }
    }
  }
}

/** The spots right around a point, which stay free so that nobody arrives in a corner. */
function listAround({ x, y }: Point): string[] {
  const keys: string[] = [];

  for (let deltaY = -1; deltaY <= 1; deltaY++) {
    for (let deltaX = -1; deltaX <= 1; deltaX++) {
      keys.push(keyOf({ x: x + deltaX, y: y + deltaY }));
    }
  }

  return keys;
}

/** A new map with a number of chambers before the arena, and a number of robots in each of them. */
export function createDungeon(random: Random, chamberCount: number, robotCount: number): Dungeon {
  const areas = layOutChambers(chamberCount);
  const corridors = areas.slice(1).map((area, i) => createCorridor(areas[i], area));
  const tiles = createTiles(areas, corridors);
  const door = { x: areas[0].left, y: areas[0].top + areas[0].size - 2 };
  const entrances = [door, ...corridors.map(({ end }) => end)];
  const lastArea = areas.at(-1)!;
  const exit = { x: lastArea.left + lastArea.size - 1, y: getMiddle(lastArea).y };
  const keepFree = new Set([...entrances, exit, ...corridors.map(({ mouth }) => mouth[1])].flatMap(listAround));
  const furniture: Placement[] = [];

  // The pieces are tried with the whole map open, before there are any barricades.
  areas.forEach((area) => furnishChamber(random, tiles, furniture, area, keepFree, door));

  const barricades = corridors.map(createBarricade);

  const chambers = areas.map((area, i): Chamber => {
    const isArena = i === areas.length - 1;
    const fromEntrance = measureSteps(getTakenSpots(tiles, furniture), entrances[i]);

    return {
      ...area,
      isArena,
      entrance: entrances[i],
      robotStarts: isArena ? [getMiddle(area)] : pickRobotStarts(random, fromEntrance, area, robotCount),
      barricade: barricades[i] ?? [],
    };
  });

  return {
    shape: {
      door: [door.x, door.y],
      tiles,
      levels: tiles.map((row) => '0'.repeat(row.length)),
      isOutdoors: true,
      isAlwaysSummer: true,
      landmarks: placeLandmarks(random, tiles),
    },
    furniture: [...furniture, ...buildWall(random, tiles), ...barricades.flat()],
    chambers,
    exit,
  };
}
