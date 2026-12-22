import { CATALOGUE } from '../../furniture/catalogue';
import { getFootprint } from '../../furniture/geometry';
import { JOINT_ARMS, JOINT_STATES } from '../../furniture/joints';
import type { Placement, Point, ShapeData } from '../../types';

// The map of a run through a maze, which is new every time: a few chambers with creatures, and an arena with a big
// creature at the end, joined by short straight corridors. Each next room goes off in any direction from the one before
// it, and keeps away from every room and corridor that it isn't joined to, so the way never crosses itself. Rooms are
// boxes with parts cut away at their corners or out of a side, which makes all kinds of shapes. A barricade closes each
// corridor until the chamber before it is done. Every chamber has a track along its edge, where the creatures that were
// helped go along without getting in the way. A wall stands around all of it. It is high at the back, and low wherever
// someone could be behind it. A gate in the wall at the back of the first chamber is where the player comes in, and one
// at the back of the arena is the way to the next map. What it is all made of depends on the style of the maze.

/**
 * How large the box around a room may be, with its track. Its width and depth together are limited, so that the whole
 * room fits on the screen of a phone.
 */
interface Sides {
  least: number;
  most: number;
  sum: number;
}

const CHAMBER_SIDES: Sides = { least: 6, most: 10, sum: 16 };
const ARENA_SIDES: Sides = { least: 9, most: 11, sum: 20 };

/** How wide a room is at least anywhere, with its track on both sides, so that there is floor in between. */
const NARROWEST = 4;

/** How much is cut away from the box of a room at least, across and along. */
const SMALLEST_CUT = 2;

/** How many spots of floor a room has at least, inside its track. */
const SMALLEST_FLOOR = 12;

/** How many spots of floor a chamber of the usual size has. How many creatures and things it has goes by this. */
const USUAL_FLOOR = 24;

/** How long a corridor can be. At its shortest, the rooms that it joins are as far apart as GAP. */
const CORRIDOR_LENGTHS = [2, 3, 3, 4];
const CORRIDOR_WIDTH = 3;

/** How far apart walkable spots that aren't joined stay at least, so that there is a wall on each side of the gap. */
const GAP = 3;

/**
 * How much more likely the way goes on straight than that it turns one way. A map picks one, so that some maps zigzag
 * and turn a lot, and others mostly go in a line.
 */
const STRAIGHTNESSES = [0.3, 1, 4];

const SHAPE_TRIES = 30;
const ROOM_TRIES = 40;
const LAYOUT_TRIES = 30;
/**
 * How often a map is laid out again to make room for both of its gates. After that, it is boxes in a line, which always
 * have a free side at the back for a gate.
 */
const GATE_TRIES = 10;

/** The sides of a room at the back, where something tall in the wall hides nobody. */
const BACK_DIRECTIONS: Point[] = [
  { x: -1, y: 0 },
  { x: 0, y: -1 },
];

/** How many steps a creature starts at least from where the player comes into its chamber. */
const START_DISTANCE = 3;

/** How far around the big creature nothing stands, so that the player can get away from its stomps. */
const ARENA_REACH = 3;

const CLUTTER_COUNT = 2;
const ARENA_CLUTTER_COUNT = 3;
const TRIES_PER_PIECE = 30;

/** How much floor a chamber has at least for a heap and a fence. */
const ROOMY_FLOOR = 24;

/** How many spots further to the front than the back of its floor the heap in a chamber can be. */
const HEAP_REACH = 2;

/** How many columns of the screen the heap in the back of a chamber covers on each side of its own. */
const HEAP_COLUMNS = 2;

/**
 * The letters of the plan of a map: the floor of a chamber, its track and the corridors, the strip around them that the
 * wall stands on, and nothing in between. The ground of the room has the letters of the style instead.
 */
const FLOOR = 'm';
export const TRACK = '=';
const WALL_STRIP = ',';
const NOTHING = '.';

/** How many spots are left free around the whole map, so that the wall fits on it. */
const MARGIN = 1;

/** How many pixels higher on the screen each next spot to the back is. */
const PIXELS_PER_STEP = 8;

/** How many columns of the screen a piece of wall covers on each side of its own. */
const COVERED_COLUMNS = 1;

/** How high a piece may be for its clearance: nothing behind it at all, something far behind it, or something close. */
export type WallHeight = 'high' | 'middle' | 'low';

/** From how many pixels of clearance a piece of each height hides nobody further than their feet. */
const CLEARANCES: Record<WallHeight, number> = { high: 48, middle: 24, low: 0 };

/** A piece and its state, and how likely it is next to the others, as a share of their sum. */
export type Choice = [type: string, state: number, weight: number];

/** What the maps of a maze are made of. Its pieces are scenery. */
export interface MazeStyle {
  /**
   * The letters of the ground of the floor of a chamber, of its track and the corridors, and of the strip under the
   * wall.
   */
  ground: { floor: string; track: string; strip: string };
  /** What the wall is made of along its straight parts. Only what is low stands where someone could be behind it. */
  wall: Record<WallHeight, Choice[]>;
  /** What stands on a corner of the wall, where the pieces of two directions meet. */
  corners: Record<WallHeight, Choice[]>;
  /**
   * Pieces for the corners that join the wall of both directions, instead of those of `corners`. A state of such a piece
   * is a sum of JOINT_ARMS, for every side on which the wall goes on. It has JOINT_STATES states for each of its looks.
   */
  joints?: Record<WallHeight, { type: string; looks: number }>;
  /** A high piece that is as long as LONG_WALL_LENGTH others, and how it is turned along y and along x. */
  longWall: { type: string; rotations: [alongY: number, alongX: number] };
  /** The low things on the floor of a chamber, which creatures and the player go around. */
  clutter: Choice[];
  /** Something tall of two by two spots at the back of a roomy chamber. */
  heap: string;
  /** Something low of one by two spots on the floor of a roomy chamber. */
  fence: string;
  /** What stands on the land behind the map, where it hides nothing. */
  landmarks: string[];
  /** What closes a corridor, which is one piece as wide as it. */
  barricade: string;
  /** The gate that the player comes out of, and goes through to the next map. It has a closed and an open state. */
  gate: string;
}

/** A piece of high wall that is as long as this many others, which stands where nobody can be behind it. */
const LONG_WALL_LENGTH = 3;

/** How often a stretch of high wall that is long enough is a long piece, from 0 to 1. */
const LONG_WALL_CHANCE = 0.3;

/** How far behind the wall a landmark stands at most, in spots. */
const LANDMARK_REACH = 5;

/** The spots around the back corner of a landmark that have no ground, so that the largest one fits. */
const LANDMARK_SPACE = [-1, 0, 1, 2, 3];

/** How many columns of the screen the largest landmark covers on each side of its own. */
const LANDMARK_COLUMNS = 4;

/** How far landmarks are apart at least, in spots. */
const LANDMARK_GAP = 7;

const DIRECTIONS: Point[] = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
];

type Random = () => number;

interface Box {
  left: number;
  top: number;
  width: number;
  depth: number;
}

/** A part of the map with a shape of its own, and the box around it. */
export interface Area extends Box {
  /** The keys of the spots that it covers. */
  spots: Set<string>;
}

export interface Chamber extends Area {
  isArena: boolean;
  /** Where the player comes in. */
  entrance: Point;
  creatureStarts: Point[];
  /** What closes the corridor to the next chamber. Empty for the arena. */
  barricade: Placement[];
}

export interface Dungeon {
  /** The plan of the map, with a letter for every spot, as [y]. */
  tiles: string[];
  shape: ShapeData;
  /** Everything that stands in it, also the barricades and the gates. */
  furniture: Placement[];
  chambers: Chamber[];
  /** The gate that the player comes out of, at the back of the first chamber. It is open. */
  entryGate: Placement;
  /** The gate at the back of the arena, which opens to the next map once the big creature is happy. It is closed. */
  exitGate: Placement;
  /** The spot in front of the exit gate, where the player goes through it. */
  exit: Point;
}

const keyOf = ({ x, y }: Point) => `${x},${y}`;

function add(first: Point, second: Point, times = 1): Point {
  return { x: first.x + second.x * times, y: first.y + second.y * times };
}

function pickWhole(random: Random, limit: number): number {
  return Math.floor(random() * limit);
}

/** A whole number from the least to the most, both included. */
function pickBetween(random: Random, least: number, most: number): number {
  return least + pickWhole(random, most - least + 1);
}

function pickOne<Item>(random: Random, items: readonly Item[]): Item {
  return items[pickWhole(random, items.length)];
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

function createArea(spots: Point[]): Area {
  const left = Math.min(...spots.map(({ x }) => x));
  const top = Math.min(...spots.map(({ y }) => y));
  const width = Math.max(...spots.map(({ x }) => x)) - left + 1;
  const depth = Math.max(...spots.map(({ y }) => y)) - top + 1;

  return { left, top, width, depth, spots: new Set(spots.map(keyOf)) };
}

export function listSpots({ spots }: Area): Point[] {
  return [...spots].map((key) => {
    const [x, y] = key.split(',').map(Number);

    return { x, y };
  });
}

function moveArea(area: Area, by: Point): Area {
  return createArea(listSpots(area).map((spot) => add(spot, by)));
}

export function isInArea(spot: Point, { spots }: Area): boolean {
  return spots.has(keyOf(spot));
}

/** Whether a spot is on the edge of an area, which is the track of a chamber. Inner corners are on it too. */
export function isOnEdge(spot: Point, area: Area): boolean {
  if (!isInArea(spot, area)) {
    return false;
  }

  for (let deltaY = -1; deltaY <= 1; deltaY++) {
    for (let deltaX = -1; deltaX <= 1; deltaX++) {
      if (!isInArea({ x: spot.x + deltaX, y: spot.y + deltaY }, area)) {
        return true;
      }
    }
  }

  return false;
}

/** The spots of an area inside its track. */
export function listFloor(area: Area): Point[] {
  return listSpots(area).filter((spot) => !isOnEdge(spot, area));
}

function getMiddle({ left, top, width, depth }: Box): Point {
  return { x: left + Math.floor(width / 2), y: top + Math.floor(depth / 2) };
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

/** Whether people and creatures can be on a kind of ground. */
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

/** The parts to cut away from a box of a size: none, some of its corners, or a notch out of the middle of a side. */
function pickCuts(random: Random, width: number, depth: number): Box[] {
  const style = random();

  if (style < 0.25) {
    return [];
  }

  const side = pickWhole(random, 4);
  const isAlongX = side < 2;
  const length = isAlongX ? width : depth;
  const other = isAlongX ? depth : width;

  if (style > 0.75 && length - 2 * NARROWEST >= SMALLEST_CUT) {
    const along = pickBetween(random, SMALLEST_CUT, length - 2 * NARROWEST);
    const across = pickBetween(random, SMALLEST_CUT, other - NARROWEST);
    const start = pickBetween(random, NARROWEST, length - NARROWEST - along);
    const end = side % 2 ? other - across : 0;

    return [
      isAlongX
        ? { left: start, top: end, width: along, depth: across }
        : { left: end, top: start, width: across, depth: along },
    ];
  }

  const corners = [0, 1, 2, 3].filter(() => random() < 0.5);
  const cutCorners = corners.length ? corners : [pickWhole(random, 4)];

  return cutCorners.map((corner) => {
    const cutWidth = pickBetween(random, SMALLEST_CUT, width - NARROWEST);
    const cutDepth = pickBetween(random, SMALLEST_CUT, depth - NARROWEST);

    return {
      left: corner % 2 ? width - cutWidth : 0,
      top: corner < 2 ? 0 : depth - cutDepth,
      width: cutWidth,
      depth: cutDepth,
    };
  });
}

/**
 * Whether a room can be played in: enough floor, which is in one piece and nowhere narrower than two spots, so that
 * creatures can get around. An arena also has free floor all around the big creature in its middle.
 */
function isPlayable(area: Area, isArena: boolean): boolean {
  const floor = listFloor(area);
  const floorKeys = new Set(floor.map(keyOf));
  const isFloor = (spot: Point) => floorKeys.has(keyOf(spot));

  if (floor.length < SMALLEST_FLOOR) {
    return false;
  }

  // Every spot of the floor is in a square of four spots of floor.
  const isWideEnough = floor.every((spot) =>
    [-1, 0].some((deltaY) =>
      [-1, 0].some((deltaX) =>
        [0, 1].every((stepY) =>
          [0, 1].every((stepX) => isFloor({ x: spot.x + deltaX + stepX, y: spot.y + deltaY + stepY })),
        ),
      ),
    ),
  );

  const reached = new Set([keyOf(floor[0])]);
  const queue = [floor[0]];

  for (const spot of queue) {
    for (const direction of DIRECTIONS) {
      const next = add(spot, direction);

      if (isFloor(next) && !reached.has(keyOf(next))) {
        reached.add(keyOf(next));
        queue.push(next);
      }
    }
  }

  const middle = getMiddle(area);
  const hasRoomAroundMiddle = [...Array(2 * ARENA_REACH + 1).keys()].every((stepY) =>
    [...Array(2 * ARENA_REACH + 1).keys()].every((stepX) =>
      isFloor({ x: middle.x - ARENA_REACH + stepX, y: middle.y - ARENA_REACH + stepY }),
    ),
  );

  return isWideEnough && reached.size === floor.length && (!isArena || hasRoomAroundMiddle);
}

/**
 * A room of a new shape, which still has to be moved to its place on the map. A plain one is a box with nothing cut
 * away.
 */
function createRoom(random: Random, isArena: boolean, isPlain: boolean): Area {
  const sides = isArena ? ARENA_SIDES : CHAMBER_SIDES;

  for (let tries = 0; tries < SHAPE_TRIES; tries++) {
    const width = pickBetween(random, sides.least, sides.most);
    const depth = pickBetween(random, sides.least, Math.min(sides.most, sides.sum - width));
    const cuts = isPlain ? [] : pickCuts(random, width, depth);
    const spots: Point[] = [];

    for (let y = 0; y < depth; y++) {
      for (let x = 0; x < width; x++) {
        if (!cuts.some((cut) => x >= cut.left && y >= cut.top && x < cut.left + cut.width && y < cut.top + cut.depth)) {
          spots.push({ x, y });
        }
      }
    }

    const area = createArea(spots);

    if (isPlayable(area, isArena)) {
      return area;
    }
  }

  const size = Math.floor(sides.sum / 2);

  return createArea([...Array(size * size).keys()].map((i) => ({ x: i % size, y: Math.floor(i / size) })));
}

/**
 * The spots of an area where a corridor can go out in a direction: the middle of a straight stretch of its edge that
 * faces that way, as wide as a corridor with a spot to spare on each side.
 */
function listDoorways(area: Area, direction: Point): Point[] {
  const across = { x: Math.abs(direction.y), y: Math.abs(direction.x) };
  const isFacing = (spot: Point) => isInArea(spot, area) && !isInArea(add(spot, direction), area);

  return listSpots(area).filter((spot) => [-2, -1, 0, 1, 2].every((step) => isFacing(add(spot, across, step))));
}

interface Corridor {
  tiles: Point[];
  /** The spots of the corridor right next to the chamber before it, which the barricade closes. */
  mouth: Point[];
  /** Where it enters the next chamber. */
  end: Point;
}

/** A straight corridor from a doorway out in a direction, which is as long as a number of spots. */
function createCorridor(doorway: Point, direction: Point, length: number): Corridor {
  const across = { x: Math.abs(direction.y), y: Math.abs(direction.x) };
  const halfWidth = Math.floor(CORRIDOR_WIDTH / 2);
  const tiles: Point[] = [];

  for (let along = 1; along <= length; along++) {
    for (let step = -halfWidth; step <= halfWidth; step++) {
      tiles.push(add(add(doorway, direction, along), across, step));
    }
  }

  return { tiles, mouth: tiles.slice(0, CORRIDOR_WIDTH), end: add(doorway, direction, length + 1) };
}

/** The direction of the next corridor: on in the same direction, or a turn, but never back. */
function pickDirection(random: Random, previous: Point | null, straightness: number): Point {
  if (!previous) {
    return pickOne(random, DIRECTIONS);
  }

  const turns = DIRECTIONS.filter(({ x, y }) => x * previous.x + y * previous.y === 0);
  const isStraight = straightness === Infinity || random() * (straightness + turns.length) < straightness;

  return isStraight ? previous : pickOne(random, turns);
}

interface Layout {
  areas: Area[];
  corridors: Corridor[];
}

/**
 * Lays out a row of rooms, each one next to the one before it with a corridor in between, or null if it got stuck.
 * The way can go in any direction, but every new room and corridor keeps away from what was there.
 */
function tryToLayOut(random: Random, chamberCount: number, isPlain: boolean): Layout | null {
  const straightness = isPlain ? Infinity : pickOne(random, STRAIGHTNESSES);
  // Which room or corridor is on each spot: room i is 2i, and the corridor after it is 2i + 1.
  const owners = new Map<string, number>();
  const claim = (spots: Point[], owner: number) => spots.forEach((spot) => owners.set(keyOf(spot), owner));
  const areas = [createRoom(random, false, isPlain)];
  const corridors: Corridor[] = [];
  let direction: Point | null = null;
  claim(listSpots(areas[0]), 0);

  /** Whether a spot is close to one that is already taken, other than those that may be. */
  const isCrowded = (spot: Point, mayBeNear: (owner: number, near: Point) => boolean) => {
    for (let deltaY = 1 - GAP; deltaY < GAP; deltaY++) {
      for (let deltaX = 1 - GAP; deltaX < GAP; deltaX++) {
        const near = { x: spot.x + deltaX, y: spot.y + deltaY };
        const owner = owners.get(keyOf(near));

        if (owner !== undefined && !mayBeNear(owner, near)) {
          return true;
        }
      }
    }

    return false;
  };

  for (let index = 1; index <= chamberCount; index++) {
    const previous = areas[index - 1];
    let isPlaced = false;

    for (let tries = 0; tries < ROOM_TRIES && !isPlaced; tries++) {
      const next = pickDirection(random, direction, straightness);
      const doorways = listDoorways(previous, next);
      const room = createRoom(random, index === chamberCount, isPlain);
      const entries = listDoorways(room, { x: -next.x, y: -next.y });

      if (!doorways.length || !entries.length) {
        continue;
      }

      const doorway = pickOne(random, doorways);
      const corridor = createCorridor(doorway, next, pickOne(random, CORRIDOR_LENGTHS));
      const entry = pickOne(random, entries);
      const placed = moveArea(room, { x: corridor.end.x - entry.x, y: corridor.end.y - entry.y });
      const along = ({ x, y }: Point) => x * next.x + y * next.y;
      const isNearCorridor = (spot: Point) =>
        corridor.tiles.some(({ x, y }) => Math.max(Math.abs(x - spot.x), Math.abs(y - spot.y)) < GAP);

      // The corridor may only be close to the room that it leaves, where that room is behind the doorway.
      const isCorridorCrowded = corridor.tiles.some((tile) =>
        isCrowded(tile, (owner, near) => owner === 2 * (index - 1) && along(near) <= along(doorway)),
      );
      // The new room may only be close to its own corridor, where that is in front of its entry.
      const isRoomCrowded = listSpots(placed).some(
        (spot) => isCrowded(spot, () => false) || (along(spot) < along(corridor.end) && isNearCorridor(spot)),
      );

      if (!isCorridorCrowded && !isRoomCrowded) {
        claim(corridor.tiles, 2 * index - 1);
        claim(listSpots(placed), 2 * index);
        areas.push(placed);
        corridors.push(corridor);
        direction = next;
        isPlaced = true;
      }
    }

    if (!isPlaced) {
      return null;
    }
  }

  return { areas, corridors };
}

/** Lays out the rooms, and moves them all so that the map starts at its margin. A plain map has boxes in a line. */
function layOut(random: Random, chamberCount: number, isPlain: boolean): Layout {
  let layout: Layout | null = null;

  for (let tries = 0; tries < LAYOUT_TRIES && !layout && !isPlain; tries++) {
    layout = tryToLayOut(random, chamberCount, false);
  }

  // Boxes in a straight line always fit.
  layout ??= tryToLayOut(random, chamberCount, true)!;

  const spots = [...layout.areas.flatMap(listSpots), ...layout.corridors.flatMap(({ tiles }) => tiles)];
  const shift = {
    x: MARGIN - Math.min(...spots.map(({ x }) => x)),
    y: MARGIN - Math.min(...spots.map(({ y }) => y)),
  };

  return {
    areas: layout.areas.map((area) => moveArea(area, shift)),
    corridors: layout.corridors.map(({ tiles, mouth, end }) => ({
      tiles: tiles.map((tile) => add(tile, shift)),
      mouth: mouth.map((tile) => add(tile, shift)),
      end: add(end, shift),
    })),
  };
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
  const spots = [...areas.flatMap(listSpots), ...corridors.flatMap(({ tiles }) => tiles)];
  const width = Math.max(...spots.map(({ x }) => x)) + 1 + MARGIN;
  const depth = Math.max(...spots.map(({ y }) => y)) + 1 + MARGIN;
  const rows = Array.from({ length: depth }, () => Array<string>(width).fill(NOTHING));

  for (const area of areas) {
    for (const spot of listSpots(area)) {
      rows[spot.y][spot.x] = isOnEdge(spot, area) ? TRACK : FLOOR;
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

/**
 * Spots for creatures on the floor of a chamber, as far apart as the chamber allows. They are away from where the
 * player comes in, or as far away as a small chamber has room for.
 */
function pickCreatureStarts(random: Random, steps: (number | null)[][], area: Area, count: number): Point[] {
  const floor = listFloor(area).filter(({ x, y }) => steps[y][x] !== null);
  const furthest = Math.max(...floor.map(({ x, y }) => steps[y][x]!));
  const candidates = floor.filter(({ x, y }) => steps[y][x]! >= Math.min(START_DISTANCE, furthest));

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

/**
 * How many creatures a chamber has: as many as asked for one of the usual size, and fewer or more by its floor. A large
 * one has at most one more, so that it doesn't get crowded.
 */
function countCreatures(area: Area, creaturesPerChamber: number): number {
  const bySize = Math.round((creaturesPerChamber * listFloor(area).length) / USUAL_FLOOR);

  return Math.max(1, Math.min(creaturesPerChamber + 1, bySize));
}

/** A gate across the mouth of a corridor, which is one piece. */
function createBarricade({ mouth }: Corridor, type: string): Placement[] {
  const [first, second] = mouth;

  return [[type, first.x, first.y, second.x > first.x ? 1 : 0]];
}

/**
 * How far below the nearest spot behind it a spot of the wall is on the screen, in pixels. Anything higher than that
 * would hide who is there. It is infinite where nobody can be behind it. Only spots that count are looked at.
 */
function getClearance(
  tiles: string[],
  { x, y }: Point,
  coveredColumns = COVERED_COLUMNS,
  counts: (spot: Point) => boolean = () => true,
): number {
  let clearance = Infinity;

  tiles.forEach((row, behindY) =>
    [...row].forEach((letter, behindX) => {
      const steps = x + y - behindX - behindY;
      const isInColumn = Math.abs(x - y - (behindX - behindY)) <= coveredColumns;

      if (isWalkable(letter) && isInColumn && steps > 0 && counts({ x: behindX, y: behindY })) {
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
  const stretch = Array.from({ length: LONG_WALL_LENGTH }, (_value, i) =>
    spots.get(keyOf(start.isAlongY ? { x: start.x, y: start.y + i } : { x: start.x + i, y: start.y })),
  );
  const fits = stretch.every(
    (spot) => spot && !used.has(keyOf(spot)) && spot.clearance === Infinity && spot.isAlongY === start.isAlongY,
  );

  return fits ? (stretch as WallSpot[]) : null;
}

/** The state of a piece that joins the wall on a corner: the sides on which the wall goes on, and one of its looks. */
function getJointState(spots: Map<string, WallSpot>, corner: WallSpot, looks: number): number {
  const arms = JOINT_ARMS.filter(({ step }) => {
    const next = spots.get(keyOf(add(corner, step)));

    return next && (next.isAlongY === null || next.isAlongY === (step.y !== 0));
  });
  const look = (corner.x * 7 + corner.y * 13) % looks;

  return arms.reduce((sum, { state }) => sum + state, 0) + look * JOINT_STATES;
}

/**
 * Builds the wall around the map: a piece on every spot of its strip. The pieces are picked by how much they may hide,
 * so the wall is only high where nobody can be behind it.
 */
function buildWall(random: Random, tiles: string[], gates: Placement[], style: MazeStyle): Placement[] {
  const spots = listWallSpots(tiles);
  const spotsByKey = new Map(spots.map((spot) => [keyOf(spot), spot]));
  const used = new Set(gates.flatMap(listCovered).map(keyOf));
  const wall: Placement[] = [];

  for (const spot of spots) {
    if (used.has(keyOf(spot))) {
      continue;
    }

    const stretch = spot.isAlongY === null ? null : findFenceStretch(spotsByKey, spot, used);

    if (stretch && random() < LONG_WALL_CHANCE) {
      const [alongY, alongX] = style.longWall.rotations;
      stretch.forEach((covered) => used.add(keyOf(covered)));
      wall.push([style.longWall.type, spot.x, spot.y, spot.isAlongY ? alongY : alongX]);

      continue;
    }

    if (spot.isAlongY === null && style.joints) {
      const { type, looks } = style.joints[spot.height];
      used.add(keyOf(spot));
      wall.push([type, spot.x, spot.y, 0, getJointState(spotsByKey, spot, looks)]);

      continue;
    }

    const choices = spot.isAlongY === null ? style.corners : style.wall;
    const [type, state] = pickChoice(random, choices[spot.height]);
    used.add(keyOf(spot));
    wall.push([type, spot.x, spot.y, spot.isAlongY === false ? 1 : 0, state]);
  }

  return wall;
}

/** Picks spots behind the map for large things. They stand apart, and where they hide nothing and nothing is. */
function placeLandmarks(random: Random, tiles: string[], types: string[]): Placement[] {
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

  for (const type of types) {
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

/**
 * Places what stands in a chamber: a heap at the back of its floor, where it hides nobody outside the chamber,
 * and low things on its floor, fewer in a small chamber.
 */
function furnishChamber(
  random: Random,
  tiles: string[],
  furniture: Placement[],
  area: Area,
  isArena: boolean,
  keepFree: Set<string>,
  door: Point,
  style: MazeStyle,
): void {
  const middle = getMiddle(area);
  const floor = listFloor(area);
  const isAllowed = (tile: Point) =>
    isInArea(tile, area) &&
    !isOnEdge(tile, area) &&
    !keepFree.has(keyOf(tile)) &&
    !(isArena && Math.max(Math.abs(tile.x - middle.x), Math.abs(tile.y - middle.y)) <= ARENA_REACH);
  const place = (piece: Placement) => tryToPlace(tiles, furniture, piece, isAllowed, door);
  const isOutside = (spot: Point) => !isInArea(spot, area);

  const back = Math.min(...floor.map(({ x, y }) => x + y));
  const heapSpots = floor
    .filter(({ x, y }) => x + y <= back + HEAP_REACH)
    .toSorted((first, second) => first.x + first.y - second.x - second.y);
  const isRoomy = floor.length >= ROOMY_FLOOR;

  for (const spot of isRoomy ? heapSpots : []) {
    if (
      getClearance(tiles, spot, HEAP_COLUMNS, isOutside) >= CLEARANCES.high &&
      place([style.heap, spot.x, spot.y, 0])
    ) {
      break;
    }
  }

  const share = floor.length / USUAL_FLOOR;
  const fenceCount = isArena || !isRoomy ? 0 : 1;
  const clutterCount = isArena ? ARENA_CLUTTER_COUNT : Math.max(1, Math.round(CLUTTER_COUNT * share));

  for (let placed = 0; placed < fenceCount; placed++) {
    for (let tries = 0; tries < TRIES_PER_PIECE; tries++) {
      const { x, y } = pickOne(random, floor);

      if (place([style.fence, x, y, pickWhole(random, 2)])) {
        break;
      }
    }
  }

  for (let placed = 0; placed < clutterCount; placed++) {
    for (let tries = 0; tries < TRIES_PER_PIECE; tries++) {
      const { x, y } = pickOne(random, floor);
      const [type, state] = pickChoice(random, style.clutter);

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

/** A swirl gate, and the spot in front of it. */
interface GateSpot {
  gate: Placement;
  front: Point;
}

/**
 * Where a swirl gate can stand: in the wall behind a straight part of the edge of an area at the back, where it hides
 * nobody, and as far from a point as it can be. Returns the gate, closed, and the spot of the track in front of its
 * middle. Null if there is no such place. Only a gate that has to be there may hide someone.
 */
function findGate(tiles: string[], area: Area, from: Point, mayHide: boolean, type: string): GateSpot | null {
  const distance = ({ x, y }: Point) => Math.hypot(x - from.x, y - from.y);
  let best: GateSpot | null = null;

  for (const direction of BACK_DIRECTIONS) {
    const across = { x: Math.abs(direction.y), y: Math.abs(direction.x) };

    for (const front of listDoorways(area, direction)) {
      const covered = [-1, 0, 1].map((step) => add(add(front, direction), across, step));
      const fits = covered.every(
        (spot) => tiles[spot.y]?.[spot.x] === WALL_STRIP && (mayHide || getClearance(tiles, spot) >= CLEARANCES.high),
      );

      if (fits && (!best || distance(front) > distance(best.front))) {
        // It looks into the map, like the pieces of the wall around it.
        best = { gate: [type, covered[0].x, covered[0].y, direction.x ? 0 : 1, 0], front };
      }
    }
  }

  return best;
}

/**
 * A new map with a number of chambers before the arena. A chamber of the usual size has the number of creatures that is
 * asked for, and a smaller or larger one fewer or more.
 */
export function createDungeon(
  random: Random,
  chamberCount: number,
  creaturesPerChamber: number,
  style: MazeStyle,
): Dungeon {
  for (let tries = 0; tries <= GATE_TRIES; tries++) {
    const isLast = tries === GATE_TRIES;
    const layout = layOut(random, chamberCount, isLast);
    const tiles = createTiles(layout.areas, layout.corridors);
    const entry = findGate(tiles, layout.areas[0], layout.corridors[0].mouth[1], isLast, style.gate);
    const exit = findGate(tiles, layout.areas.at(-1)!, layout.corridors.at(-1)!.end, isLast, style.gate);

    if (entry && exit) {
      return furnishDungeon(random, { ...layout, tiles }, entry, exit, creaturesPerChamber, style);
    }
  }

  throw new Error('Boxes in a line always have a free side at the back of the first and the last one.');
}

/**
 * Puts creatures, furniture, a wall and the gates in a map that is laid out. The player comes out of the entry gate.
 */
function furnishDungeon(
  random: Random,
  { areas, corridors, tiles }: Layout & { tiles: string[] },
  { gate: [type, x, y, rotation], front: door }: GateSpot,
  { gate: exitGate, front: exit }: GateSpot,
  creaturesPerChamber: number,
  style: MazeStyle,
): Dungeon {
  const entryGate: Placement = [type, x, y, rotation, 1];
  const gates = [entryGate, exitGate];
  const entrances = [door, ...corridors.map(({ end }) => end)];
  const isArena = (i: number) => i === areas.length - 1;
  // Creatures get their spots before anything stands in the chambers, so that every chamber has room for them.
  const creatureStarts = areas.map((area, i) =>
    isArena(i)
      ? [getMiddle(area)]
      : pickCreatureStarts(
          random,
          measureSteps(getTakenSpots(tiles, []), entrances[i]),
          area,
          countCreatures(area, creaturesPerChamber),
        ),
  );
  const keepFree = new Set([
    ...[...entrances, exit, ...corridors.map(({ mouth }) => mouth[1])].flatMap(listAround),
    ...creatureStarts.flat().map(keyOf),
  ]);
  const furniture: Placement[] = [];

  // The pieces are tried with the whole map open, before there are any barricades.
  areas.forEach((area, i) => furnishChamber(random, tiles, furniture, area, isArena(i), keepFree, door, style));

  const barricades = corridors.map((corridor) => createBarricade(corridor, style.barricade));
  const groundLetters: Record<string, string> = {
    [FLOOR]: style.ground.floor,
    [TRACK]: style.ground.track,
    [WALL_STRIP]: style.ground.strip,
  };

  const chambers = areas.map((area, i): Chamber => ({
    ...area,
    isArena: isArena(i),
    entrance: entrances[i],
    creatureStarts: creatureStarts[i],
    barricade: barricades[i] ?? [],
  }));

  return {
    tiles,
    shape: {
      door: [door.x, door.y],
      tiles: tiles.map((row) => [...row].map((letter) => groundLetters[letter] ?? letter).join('')),
      levels: tiles.map((row) => '0'.repeat(row.length)),
      isOutdoors: true,
      isAlwaysSummer: true,
      landmarks: placeLandmarks(random, tiles, style.landmarks),
    },
    furniture: [...furniture, ...buildWall(random, tiles, gates, style), ...barricades.flat(), ...gates],
    chambers,
    entryGate,
    exitGate,
    exit,
  };
}
