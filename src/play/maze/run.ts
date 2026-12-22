import { pickRandom, randomBelow } from '../../random';
import { isCalm } from '../../settings';
import { playBlip, playChime, playErrorBlip } from '../../sound';
import type { Point, Point3D } from '../../types';
import { getPosition, leapTo, player, stopMoving, walkTo } from '../../world/characters';
import { findPath, getFacing } from '../../world/pathfinding';
import { removeFurniture } from '../../world/room';
import { clock, room } from '../../world/state';
import { countMistake, getCurrentEase } from '../challenge';
import type { Activity } from '../activity';
import { countTowardsGoal, isOneStepAway } from '../collection';
import { completeTask } from '../completeTask';
import { showEffect } from '../effects';
import { type EaseRange, pickByEase } from '../level';
import { play } from '../playState';
import { type Drop, getDropSeconds, getDropState, placeDrops } from './drops';
import { type Area, type Chamber, type Dungeon, getTakenSpots, isInArea, measureSteps, TRACK } from './dungeon';
import { getSpotFill, listSpotsInCircle, listSpotsInLine, type WarningSpot } from './warnings';

// The rules of a run through a maze. The creatures of a chamber wake up when the player comes in. They roam, warn where
// they are going to land with spots on the floor, and are dazed for a moment after they land. That is when the player
// can help them a bit, such as by tightening a loose bolt of a robot. A creature that needs no more help is happy, and
// goes to the track along the edge, where it follows the player without getting in the way. Being where a creature
// lands only pushes the player away, but after a few times the creatures of the chamber are all as they were, and it
// starts over. What fell out stays.

/** How often the player can be where a creature lands before the chamber starts over. */
export const HITS_TO_LOSE = 3;

/** How long the player takes for a step that is diagonal, which is the slowest one. */
const SLOWEST_STEP_SECONDS = 0.39;

/** How long a child needs to see a warning and react to it, on top of the time to walk away. */
export const REACTION_SECONDS = 0.5;

const LEAP_SECONDS = 0.35;
const JOLT_SECONDS = 0.35;
const HAPPY_SECONDS = 1.2;
const CHEER_SECONDS = 1.4;
const STEP_SECONDS = 0.42;

/** How close helpers like to be to the player, and how far they stay away at least, counted in spots. */
const HELPER_DISTANCE = 4;
const HELPER_SPACE = 2;

/** How far from the player a creature may land when the spot of the player is claimed by another creature. */
const LANDING_REACH = 2;

/** How long a creature roams on when there was no room for it to land, in seconds. */
const RETRY_SECONDS = 0.6;

/** How soon after the last one the player can toss something again, in seconds. */
const TOSS_GAP = 0.2;

/** Where the player tosses from, and how much higher than a straight line it flies, in pixels. */
const TOSS_HEIGHT = 16;
const TOSS_ARC = 14;

const PARTS_PER_MARK = 1;
const PARTS_WHEN_HAPPY = 2;
/** The big creature shakes out a whole pile at the end of a run. */
const PARTS_WHEN_BIG_IS_HAPPY = 10;

/** How many parts build a piece. */
export const PARTS_PER_PIECE = 120;

/** Catching parts quickly one after another plays higher and higher notes. */
const CHAIN_NOTES = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
const CHAIN_ROOT = 72;
const CHAIN_PAUSE = 1.2;

/** How many points of a straight line are checked for each spot that it goes. */
const WAY_SAMPLES = 16;

/** At most this many creatures follow the player. The others stay on the track of their own chamber. */
const MOST_HELPERS = 4;

/**
 * How many chambers with little creatures a run has at least. It can have one more. The arena of the big creature comes
 * after them.
 */
const CHAMBER_COUNTS: EaseRange = { veryHard: 6, hard: 5, medium: 4, easy: 3 };
/** How many creatures a chamber of the usual size has. A smaller one has fewer, and a larger one more. */
const CREATURE_COUNTS: EaseRange = { veryHard: 4, hard: 3, easy: 2 };
const NEED_COUNTS: EaseRange = { veryHard: 3, hard: 3, easy: 2 };
/** How much help the big creature needs, so that the end of a run feels like a real challenge. */
const BIG_NEED_COUNTS: EaseRange = { veryHard: 60, hard: 50, easy: 40 };
/** How long the player can't help after a creature landed on them, in seconds. */
const STUN_SECONDS: EaseRange = { veryHard: 2.5, hard: 2, medium: 1.4, easy: 0.8 };
const WARNING_SECONDS: EaseRange = { veryHard: 1.1, hard: 1.5, easy: 2.6 };
const DAZED_SECONDS: EaseRange = { veryHard: 1.8, hard: 2.6, easy: 5 };
const ROAM_SECONDS: EaseRange = { veryHard: 1.2, hard: 2, easy: 3.6 };
/** How far around the player a creature lands. 0 is the spot of the player alone. */
const HOP_RADII: EaseRange = { veryHard: 1, hard: 1, medium: 0.4, easy: 0 };
const ZOOM_LENGTHS: EaseRange = { veryHard: 5, hard: 4, easy: 2 };
const STOMP_RADII: EaseRange = { veryHard: 3, hard: 2, easy: 1 };
/** Single spots around the player while the big creature stomps. */
const SPARK_COUNTS: EaseRange = { veryHard: 4, hard: 2, easy: 0 };

/** What makes the creatures of one maze different from those of another. */
export interface MazeKind {
  /** How far the player can be from a little creature and from the big one to help it, counted in spots. */
  reach: { small: number; big: number };
  /**
   * For help that the player tosses, such as a snack: how long it flies, in seconds, and how high it goes into a little
   * creature and into the big one, in pixels. Without this, the player helps by hand.
   */
  toss?: { seconds: number; heights: { small: number; big: number } };
  /** How many marks the big creature has, which it loses one by one while it is being helped. */
  bigMarks: number;
  /** How many kinds of parts come out of the creatures. */
  partKinds: number;
  /** A new look for a little creature. Only the maze knows what is in it. */
  createLook: () => unknown;
}

export type CreatureState = 'asleep' | 'roam' | 'windUp' | 'leap' | 'dazed' | 'jolt' | 'happy' | 'follow' | 'stay';

/** Spots that fill up together, from their outer ring to the middle. */
interface WarningShape {
  spots: WarningSpot[];
  outerRing: number;
}

interface Attack {
  shapes: WarningShape[];
  /** Where the creature lands. */
  landing: Point;
  seconds: number;
  /** How far along it is, in seconds. */
  age: number;
}

export interface Creature {
  /** Also the id of its figure. */
  id: number;
  isBig: boolean;
  /** What it looks like, which only the maze knows. */
  look: unknown;
  /** The index of the chamber that it belongs to, and where it stays until it is happy. */
  chamber: number;
  /** Like the position of a character, so whole numbers are the middle of a spot. */
  x: number;
  y: number;
  facing: number;
  /** What it shows of the help that it needs, such as the loose bolts of a robot. */
  marks: number;
  /** How much help it still needs, and needed at first. A little creature shows a mark for every bit. */
  needsLeft: number;
  needsTotal: number;
  state: CreatureState;
  /** Seconds until the state changes, if it changes by itself. */
  timeLeft: number;
  /** What is left of being dazed while it jolts from some help. */
  dazedLeft: number;
  /** Where it walks to, one spot after another. */
  path: Point[];
  attack: Attack | null;
  /** Where it leaps from. */
  leapStart: Point;
  /** Seconds since it started doing what it does now, for its animation. */
  age: number;
  /** Seconds since it was made, so that creatures don't move at the same time. */
  clock: number;
  /** When it became happy, so that the ones that became happy last follow the player. */
  happyAt: number;
}

/** A part on its way to the player. */
export interface FlyingPart {
  id: number;
  /** Which kind of part of the maze it is. */
  part: number;
  drop: Drop;
  startedAt: number;
}

/** Help on its way to a creature, such as a snack that the player tossed. */
export interface Toss {
  id: number;
  creature: Creature;
  /** Where it was tossed from: x and y in tiles, z in pixels. */
  from: Point3D;
  startedAt: number;
}

interface Settings {
  creatureCount: number;
  needCount: number;
  bigNeedCount: number;
  stunSeconds: number;
  warningSeconds: number;
  dazedSeconds: number;
  roamSeconds: number;
  hopRadius: number;
  zoomLength: number;
  stompRadius: number;
  sparkCount: number;
}

export const run = {
  kind: null as MazeKind | null,
  dungeon: null as Dungeon | null,
  /** Which spots are taken, as [y][x]. Barricades are taken until they are gone. */
  taken: [] as boolean[][],
  creatures: [] as Creature[],
  /** The chamber whose creatures are next. All chambers before it are done. */
  chamberIndex: 0,
  /** The chamber that the player was in last. They can be in a corridor too. */
  playerChamber: 0,
  hits: 0,
  /** Whether the big creature is happy, so that the exit is open. */
  isDone: false,
  parts: [] as FlyingPart[],
  tosses: [] as Toss[],
  /** When the player tossed something last. */
  lastTossAt: -Infinity,
  /** How many parts were caught in a row, and when the last one was. */
  chain: { count: 0, lastAt: -Infinity },
  nextId: 1,
  /** How many parts the player caught in this run. */
  caughtCount: 0,
  /** Until when the helpers cheer, in the time of the clock. */
  cheerUntil: -Infinity,
  /** Until when the player is dizzy after a creature landed on them, and can't help. */
  stunnedUntil: -Infinity,
  /** How long that is in all, for what the player sees of it. */
  stunSeconds: 0,
  /** When the player caught the last part. */
  lastCatchAt: -Infinity,
  /**
   * Parts that would finish a piece while creatures are still busy. They count once the chamber is done, because the
   * card of a new piece covers part of the screen.
   */
  heldParts: 0,
};

const keyOf = ({ x, y }: Point) => `${x},${y}`;

function getSpot({ x, y }: Point): Point {
  return { x: Math.round(x), y: Math.round(y) };
}

function getSettings(): Settings {
  const ease = getCurrentEase();
  const pick = (range: EaseRange) => pickByEase(range, ease);

  return {
    creatureCount: Math.round(pick(CREATURE_COUNTS)),
    needCount: Math.round(pick(NEED_COUNTS)),
    bigNeedCount: Math.round(pick(BIG_NEED_COUNTS)),
    stunSeconds: pick(STUN_SECONDS),
    warningSeconds: pick(WARNING_SECONDS),
    dazedSeconds: pick(DAZED_SECONDS),
    roamSeconds: pick(ROAM_SECONDS),
    hopRadius: Math.round(pick(HOP_RADII)),
    zoomLength: Math.round(pick(ZOOM_LENGTHS)),
    stompRadius: Math.round(pick(STOMP_RADII)),
    sparkCount: Math.round(pick(SPARK_COUNTS)),
  };
}

/** How many chambers a new run has at the current level, before the arena. */
export function countChambers(): number {
  return Math.round(pickByEase(CHAMBER_COUNTS, getCurrentEase())) + randomBelow(2);
}

/** How many creatures a chamber of the usual size has at the current level. */
export function countCreatures(): number {
  return getSettings().creatureCount;
}

function getChamber(index: number): Chamber {
  return run.dungeon!.chambers[index];
}

function createCreature(start: Point, chamber: number, isBig: boolean, needs: number): Creature {
  const kind = run.kind!;

  return {
    id: run.nextId++,
    isBig,
    look: kind.createLook(),
    chamber,
    x: start.x,
    y: start.y,
    facing: randomBelow(8),
    marks: isBig ? kind.bigMarks : needs,
    needsLeft: needs,
    needsTotal: needs,
    state: 'asleep',
    timeLeft: 0,
    dazedLeft: 0,
    path: [],
    attack: null,
    leapStart: start,
    age: 0,
    clock: Math.random() * 10,
    happyAt: 0,
  };
}

/** The creatures of a chamber as they are at its start, asleep until the player comes in. */
function createChamberCreatures(index: number): Creature[] {
  const { needCount, bigNeedCount } = getSettings();
  const { creatureStarts, isArena } = getChamber(index);

  return creatureStarts.map((start) => createCreature(start, index, isArena, isArena ? bigNeedCount : needCount));
}

/** Starts a run through a map of a kind of maze, which is the current room. */
export function startDungeon(dungeon: Dungeon, kind: MazeKind): void {
  Object.assign(run, {
    kind,
    dungeon,
    taken: getTakenSpots(dungeon.tiles, dungeon.furniture),
    chamberIndex: 0,
    playerChamber: 0,
    hits: 0,
    isDone: false,
  });
  run.creatures = dungeon.chambers.flatMap((_chamber, index) => createChamberCreatures(index));
}

/** Starts a new run, without helpers. */
export function resetRun(): void {
  Object.assign(run, {
    dungeon: null,
    taken: [],
    creatures: [],
    chamberIndex: 0,
    playerChamber: 0,
    hits: 0,
    isDone: false,
    parts: [],
    tosses: [],
    lastTossAt: -Infinity,
    chain: { count: 0, lastAt: -Infinity },
    caughtCount: 0,
    cheerUntil: -Infinity,
    stunnedUntil: -Infinity,
    stunSeconds: 0,
    lastCatchAt: -Infinity,
    heldParts: 0,
  });
}

/** How many chambers are done, also the arena. */
export function countDoneChambers(): number {
  return run.isDone ? (run.dungeon?.chambers.length ?? 0) : run.chamberIndex;
}

function getPlayerSpot(): Point {
  const [x, y] = getPosition(player);

  return { x: Math.round(x), y: Math.round(y) };
}

function isFree(spot: Point): boolean {
  return run.taken[spot.y]?.[spot.x] === false;
}

function isTrack({ x, y }: Point): boolean {
  return run.dungeon?.tiles[y]?.[x] === TRACK;
}

function getDistance(first: Point, second: Point): number {
  return Math.max(Math.abs(first.x - second.x), Math.abs(first.y - second.y));
}

/** How long a warning has to last so that the player can walk out of it from anywhere in it, and then some. */
export function getFairSeconds(shapes: WarningShape[], warningSeconds: number): number {
  const stepsOut = Math.max(0, ...shapes.map(({ outerRing }) => outerRing + 1));

  return Math.max(warningSeconds, stepsOut * SLOWEST_STEP_SECONDS + REACTION_SECONDS);
}

/**
 * The spots that other creatures stand on, walk to, land on or warn about. Every creature keeps to spots of its own, so
 * that two of them are never on top of each other, where the player couldn't reach the one behind.
 */
function listClaimedSpots(except: Creature): Set<string> {
  const claimed = new Set<string>();

  for (const creature of run.creatures) {
    if (creature === except) {
      continue;
    }

    claimed.add(keyOf(getSpot(creature)));
    const goal = creature.path.at(-1);

    if (goal) {
      claimed.add(keyOf(goal));
    }

    if (creature.attack) {
      claimed.add(keyOf(creature.attack.landing));
      creature.attack.shapes.forEach(({ spots }) => spots.forEach(({ tile }) => claimed.add(keyOf(tile))));
    }
  }

  return claimed;
}

/** Whether a creature can go to a spot: inside its area, and not claimed by another creature. */
function isOpenFor(spot: Point, claimed: Set<string>, area: Area): boolean {
  return isFree(spot) && isInArea(spot, area) && !claimed.has(keyOf(spot));
}

/**
 * Whether something that goes in a straight line from one spot to another stays above its area all the way. A room
 * can have a part cut away, which a creature doesn't cross.
 */
function isWayInArea(from: Point, to: Point, area: Area): boolean {
  const samples = getDistance(from, to) * WAY_SAMPLES;

  for (let sample = 1; sample < samples; sample++) {
    const share = sample / samples;
    const spot = getSpot({ x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share });

    if (!isInArea(spot, area)) {
      return false;
    }
  }

  return true;
}

/**
 * The spot nearest to a target in an area that nobody else claims and that a creature can leap to in a straight line,
 * or null if there is none close by.
 */
function findLanding(from: Point, target: Point, claimed: Set<string>, area: Area): Point | null {
  for (let reach = 0; reach <= LANDING_REACH; reach++) {
    const ring: Point[] = [];

    for (let y = target.y - reach; y <= target.y + reach; y++) {
      for (let x = target.x - reach; x <= target.x + reach; x++) {
        const spot = { x, y };

        if (getDistance(spot, target) === reach && isOpenFor(spot, claimed, area) && isWayInArea(from, spot, area)) {
          ring.push(spot);
        }
      }
    }

    if (ring.length) {
      return pickRandom(ring);
    }
  }

  return null;
}

function keepOpenSpots(spots: WarningSpot[], claimed: Set<string>, area: Area): WarningSpot[] {
  return spots.filter(({ tile }) => isOpenFor(tile, claimed, area));
}

/** Leaps onto the player, or as close as it can get, with a circle around where it lands. */
function planHop(creature: Creature, settings: Settings, claimed: Set<string>): Attack | null {
  const area = getChamber(creature.chamber);
  const landing = findLanding(getSpot(creature), getPlayerSpot(), claimed, area);

  if (!landing) {
    return null;
  }

  const spots = keepOpenSpots(listSpotsInCircle(landing, settings.hopRadius), claimed, area);
  const shapes = [{ spots, outerRing: settings.hopRadius }];

  return { shapes, landing, seconds: getFairSeconds(shapes, settings.warningSeconds), age: 0 };
}

/** Zooms in a straight line towards the player, until something or another creature is in the way. */
function planZoom(creature: Creature, settings: Settings, claimed: Set<string>): Attack | null {
  const area = getChamber(creature.chamber);
  const target = getPlayerSpot();
  const step = { x: Math.sign(target.x - creature.x), y: Math.sign(target.y - creature.y) };

  // The player is right where the creature is, so there is no way to zoom.
  if (!step.x && !step.y) {
    return null;
  }

  const start = getSpot(creature);
  let length = 0;
  const getNext = () => ({ x: start.x + step.x * (length + 1), y: start.y + step.y * (length + 1) });

  while (length < settings.zoomLength && isOpenFor(getNext(), claimed, area) && isWayInArea(start, getNext(), area)) {
    length++;
  }

  if (length < 2) {
    return null;
  }

  const spots = listSpotsInLine(start, step, length);
  const shapes = [{ spots, outerRing: length - 1 }];

  // Walking out of a line takes one step, wherever in it the player is.
  return {
    shapes,
    landing: spots.at(-1)!.tile,
    seconds: getFairSeconds([{ spots, outerRing: 0 }], settings.warningSeconds),
    age: 0,
  };
}

/** Stomps where it stands, with a few single spots around the player. */
function planStomp(creature: Creature, settings: Settings): Attack {
  const area = getChamber(creature.chamber);
  const nobody = new Set<string>();
  const stomp = {
    spots: keepOpenSpots(listSpotsInCircle(creature, settings.stompRadius), nobody, area),
    outerRing: settings.stompRadius,
  };
  const taken = new Set(stomp.spots.map(({ tile }) => keyOf(tile)));
  const sparks: WarningShape[] = [];
  const playerSpot = getPlayerSpot();

  for (let tries = 0; sparks.length < settings.sparkCount && tries < 40; tries++) {
    const tile = sparks.length
      ? { x: playerSpot.x + randomBelow(5) - 2, y: playerSpot.y + randomBelow(5) - 2 }
      : playerSpot;

    if (isOpenFor(tile, taken, area)) {
      taken.add(keyOf(tile));
      sparks.push({ spots: [{ tile, ring: 0 }], outerRing: 0 });
    }
  }

  const shapes = [stomp, ...sparks];

  return { shapes, landing: creature, seconds: getFairSeconds(shapes, settings.warningSeconds), age: 0 };
}

/** What the creature is going to do, or null if every spot near the player is claimed by others for now. */
function planAttack(creature: Creature): Attack | null {
  const settings = getSettings();

  if (creature.isBig) {
    return planStomp(creature, settings);
  }

  const claimed = listClaimedSpots(creature);
  const zoom = Math.random() < 0.5 ? planZoom(creature, settings, claimed) : null;

  return zoom ?? planHop(creature, settings, claimed);
}

function setState(creature: Creature, state: CreatureState, timeLeft = 0): void {
  Object.assign(creature, { state, timeLeft, age: 0 });
}

/** Walks to a spot of its chamber near the player that no other creature claims. */
function roamNearPlayer(creature: Creature): void {
  const claimed = listClaimedSpots(creature);
  const area = getChamber(creature.chamber);
  const target = getPlayerSpot();
  const options: Point[] = [];

  for (let y = target.y - 3; y <= target.y + 3; y++) {
    for (let x = target.x - 3; x <= target.x + 3; x++) {
      if (isOpenFor({ x, y }, claimed, area) && (x !== target.x || y !== target.y)) {
        options.push({ x, y });
      }
    }
  }

  if (options.length) {
    const path = findPath(getSpot(creature), pickRandom(options)) ?? [];

    // A creature keeps to its own chamber, also on the way.
    creature.path = path.every((spot) => isInArea(spot, area)) ? path : [];
  }
}

/** The way to a spot over the track and the corridors, or null if there is none. */
function findTrackPath(start: Point, goal: Point): Point[] | null {
  const grid = run.taken.map((row, y) => row.map((isTaken, x) => isTaken || !isTrack({ x, y })));
  const steps = measureSteps(grid, goal);

  if (steps[start.y]?.[start.x] === null || steps[start.y]?.[start.x] === undefined) {
    return null;
  }

  // Walks back from the start towards the goal, always to a spot that is one step closer.
  const path: Point[] = [];
  let spot = start;

  while (steps[spot.y][spot.x]! > 0) {
    const step = steps[spot.y][spot.x]!;
    const next = [-1, 0, 1]
      .flatMap((deltaY) => [-1, 0, 1].map((deltaX) => ({ x: spot.x + deltaX, y: spot.y + deltaY })))
      .find(({ x, y }) => steps[y]?.[x] === step - 1)!;
    path.push(next);
    spot = next;
  }

  return path;
}

/** Where a helper goes: a spot of the track near the player, but not right next to them. */
function pickHelperSpot(creature: Creature): Point | null {
  const claimed = listClaimedSpots(creature);
  const playerSpot = getPlayerSpot();
  let best: Point | null = null;
  let bestDistance = Infinity;

  run.taken.forEach((row, y) =>
    row.forEach((isTaken, x) => {
      const spot = { x, y };
      const distance = getDistance(spot, playerSpot);

      if (
        !isTaken &&
        isTrack(spot) &&
        distance >= HELPER_SPACE &&
        !claimed.has(keyOf(spot)) &&
        distance < bestDistance
      ) {
        best = spot;
        bestDistance = distance;
      }
    }),
  );

  return best;
}

/** Moves along the path, a spot at a time. */
function walkAlong(creature: Creature, seconds: number): void {
  const next = creature.path[0];

  if (!next) {
    creature.x = Math.round(creature.x);
    creature.y = Math.round(creature.y);

    return;
  }

  const deltaX = next.x - creature.x;
  const deltaY = next.y - creature.y;
  const distance = Math.hypot(deltaX, deltaY);
  const reach = seconds / STEP_SECONDS;

  if (distance) {
    creature.facing = getFacing(Math.sign(deltaX), Math.sign(deltaY));
  }

  if (distance <= reach) {
    Object.assign(creature, { x: next.x, y: next.y });
    creature.path.shift();
  } else {
    creature.x += (deltaX / distance) * reach;
    creature.y += (deltaY / distance) * reach;
  }
}

function faceTowards(creature: Creature, target: Point): void {
  const deltaX = Math.sign(target.x - creature.x);
  const deltaY = Math.sign(target.y - creature.y);

  if (deltaX || deltaY) {
    creature.facing = getFacing(deltaX, deltaY);
  }
}

/** The free spot nearest to the player that isn't in one of the spots, or null if there is none. */
function findNearestSpotOutside(unsafe: Set<string>): Point | null {
  const steps = measureSteps(run.taken, getPlayerSpot());
  let safest: Point | null = null;
  let fewest = Infinity;

  steps.forEach((row, y) =>
    row.forEach((step, x) => {
      if (step !== null && step < fewest && !unsafe.has(keyOf({ x, y }))) {
        fewest = step;
        safest = { x, y };
      }
    }),
  );

  return safest;
}

/**
 * Where to push the player after a creature landed on them: out of its spots, and also out of all other warnings, or
 * the push could land them in the next hit before they can do anything.
 */
function findSafeSpot(spots: Point[]): Point | null {
  const unsafe = new Set(spots.map(keyOf));
  const warned = new Set([...unsafe, ...listWarnings().map(({ tile }) => keyOf(tile))]);

  return findNearestSpotOutside(warned) ?? findNearestSpotOutside(unsafe);
}

/** Wakes the creatures of a chamber, which start to roam. */
function wakeUp(index: number): void {
  for (const creature of run.creatures) {
    if (creature.chamber === index && creature.state === 'asleep') {
      setState(creature, 'roam', getSettings().roamSeconds * (0.6 + Math.random() * 0.8));
    }
  }
}

/** Makes the creatures of the current chamber as they were at its start, and puts the player where they came in. */
function startChamberOver(): void {
  const index = run.chamberIndex;
  showEffect(player, 'spiral');
  playBlip(220, 0.2);
  run.hits = 0;
  run.creatures = [...run.creatures.filter(({ chamber }) => chamber !== index), ...createChamberCreatures(index)];
  stopMoving(player);
  leapTo(player, getChamber(index).entrance);
  wakeUp(index);
}

/** Whether the player is still dizzy from a creature that landed on them. */
export function isStunned(): boolean {
  return clock.now < run.stunnedUntil;
}

/** How much of being dizzy is left, from 1 right after the hit to 0. */
export function getStunShare(): number {
  return isStunned() ? (run.stunnedUntil - clock.now) / run.stunSeconds : 0;
}

function hitPlayer(spots: Point[]): void {
  run.hits++;
  countMistake();
  showEffect(player, 'spiral');
  playBlip(260, 0.12);
  run.stunSeconds = getSettings().stunSeconds;
  run.stunnedUntil = clock.now + run.stunSeconds;

  if (run.hits >= HITS_TO_LOSE) {
    startChamberOver();

    return;
  }

  const safeSpot = findSafeSpot(spots);

  if (safeSpot) {
    stopMoving(player);
    leapTo(player, safeSpot);
  }
}

/** The creature lands: whoever is in a warning is pushed away. */
function land(creature: Creature): void {
  const spots = creature.attack!.shapes.flatMap(({ spots: shapeSpots }) => shapeSpots.map(({ tile }) => tile));
  const playerSpot = getPlayerSpot();
  Object.assign(creature, { x: creature.attack!.landing.x, y: creature.attack!.landing.y, attack: null });
  setState(creature, 'dazed', getSettings().dazedSeconds);

  if (spots.some(({ x, y }) => x === playerSpot.x && y === playerSpot.y)) {
    hitPlayer(spots);
  }
}

/** Warns where it is going to land, or roams on for a moment if there is no room for it near the player. */
function startAttack(creature: Creature): void {
  const attack = planAttack(creature);

  if (!attack) {
    creature.timeLeft = RETRY_SECONDS;

    return;
  }

  creature.attack = attack;
  creature.leapStart = { x: creature.x, y: creature.y };
  faceTowards(creature, attack.landing);
  setState(creature, 'windUp', attack.seconds - LEAP_SECONDS);
}

function updateWildCreature(creature: Creature, seconds: number): void {
  creature.timeLeft -= seconds;

  switch (creature.state) {
    case 'roam':
      walkAlong(creature, seconds);

      // Standing still, it keeps an eye on the player. The big creature never walks, so it would face anywhere.
      if (!creature.path.length) {
        faceTowards(creature, getPlayerSpot());
      }

      if (!creature.path.length && creature.timeLeft <= 0) {
        startAttack(creature);
      } else if (!creature.path.length && !creature.isBig) {
        roamNearPlayer(creature);
      }

      break;
    case 'windUp':
      creature.attack!.age += seconds;

      if (creature.timeLeft <= 0) {
        setState(creature, 'leap', LEAP_SECONDS);
      }

      break;
    case 'leap': {
      creature.attack!.age += seconds;
      const share = Math.min(1, 1 - creature.timeLeft / LEAP_SECONDS);
      const { landing } = creature.attack!;
      creature.x = creature.leapStart.x + (landing.x - creature.leapStart.x) * share;
      creature.y = creature.leapStart.y + (landing.y - creature.leapStart.y) * share;

      if (creature.timeLeft <= 0) {
        land(creature);
      }

      break;
    }
    case 'dazed':
      if (creature.timeLeft <= 0) {
        setState(creature, 'roam', getSettings().roamSeconds);
      }

      break;
    case 'jolt':
      if (creature.timeLeft <= 0) {
        setState(creature, 'dazed', creature.dazedLeft);
      }

      break;
    default:
      break;
  }
}

/** Goes to the track first, and from there to a spot of it near the player when they are far away. */
function moveHelper(creature: Creature): void {
  const spot = getSpot(creature);
  const playerSpot = getPlayerSpot();
  const isTooFar = getDistance(spot, playerSpot) > HELPER_DISTANCE;
  const isTooClose = getDistance(spot, playerSpot) < HELPER_SPACE;

  if (!isTrack(spot) || isTooFar || isTooClose) {
    const goal = pickHelperSpot(creature);

    if (goal) {
      creature.path = (isTrack(spot) ? findTrackPath(spot, goal) : findPath(spot, goal)) ?? [];
    }
  }
}

function updateFriendlyCreature(creature: Creature, seconds: number): void {
  creature.timeLeft -= seconds;

  if (creature.state === 'happy' && creature.timeLeft <= 0) {
    setState(creature, 'follow');
  }

  if (creature.state === 'follow' || creature.state === 'stay') {
    walkAlong(creature, seconds);
  }

  if (creature.state === 'follow' && !creature.path.length) {
    moveHelper(creature);
  }

  if (creature.state === 'stay' && !creature.path.length && !isTrack(getSpot(creature))) {
    const goal = pickHelperSpot(creature);
    creature.path = goal ? (findPath(getSpot(creature), goal) ?? []) : [];
  }

  if (!creature.path.length && creature.state !== 'happy') {
    faceTowards(creature, getPlayerSpot());
  }
}

export function isFriendly({ state }: Creature): boolean {
  return state === 'happy' || state === 'follow' || state === 'stay';
}

/** Whether a tap on a creature does something. A tap on any other goes through it, to what is behind. */
export function canBeTapped(creature: Creature): boolean {
  return !isFriendly(creature) && creature.state !== 'asleep';
}

/** Whether a creature that is happy is cheering for the player right now. */
export function isCheering(creature: Creature): boolean {
  return isFriendly(creature) && !creature.path.length && clock.now < run.cheerUntil;
}

function cheer(): void {
  run.cheerUntil = clock.now + CHEER_SECONDS;
}

/** Only the creatures that became happy last follow the player. The others stay where they are, on their track. */
function limitHelpers(): void {
  const helpers = run.creatures
    .filter(({ state, isBig }) => !isBig && (state === 'follow' || state === 'happy'))
    .sort((first, second) => second.happyAt - first.happyAt);

  for (const helper of helpers.slice(MOST_HELPERS)) {
    setState(helper, 'stay');
    helper.path = [];
  }
}

/** Parts fly out around a creature. */
function dropParts(creature: Creature, count: number): void {
  const from: Point3D = { x: creature.x, y: creature.y, z: creature.isBig ? 24 : 12 };

  placeDrops(from, count, Math.random() * Math.PI * 2).forEach((drop) => {
    run.parts.push({ id: run.nextId++, part: randomBelow(run.kind!.partKinds), drop, startedAt: clock.now });
  });
}

/** Whether creatures of the chamber with the player are still awake and need help. */
function isBusy(): boolean {
  return (
    !run.isDone && run.creatures.some((creature) => creature.chamber === run.chamberIndex && canBeTapped(creature))
  );
}

/** Counts a part towards the piece, unless it would finish the piece while creatures are busy. */
function countPart(): void {
  const { activity } = play;

  if (!activity) {
    return;
  }

  if (isOneStepAway(activity) && isBusy()) {
    run.heldParts++;
  } else {
    countTowardsGoal(activity);
  }
}

/** Counts the parts that waited for a calm moment. Also when the player stops, so that nothing is lost. */
export function countHeldParts(activity: Pick<Activity, 'id' | 'stepsPerGoal'>): void {
  for (; run.heldParts > 0; run.heldParts--) {
    countTowardsGoal(activity);
  }
}

function catchPart(): void {
  const { chain } = run;
  chain.count = clock.now - chain.lastAt < CHAIN_PAUSE ? chain.count + 1 : 0;
  chain.lastAt = clock.now;
  run.caughtCount++;
  run.lastCatchAt = clock.now;
  playChime(CHAIN_ROOT + CHAIN_NOTES[Math.min(chain.count, CHAIN_NOTES.length - 1)]);
  countPart();
}

function updateParts(): void {
  run.parts = run.parts.filter(({ drop, startedAt }) => {
    const isCaught = clock.now - startedAt >= getDropSeconds(drop);

    if (isCaught) {
      catchPart();
    }

    return !isCaught;
  });
}

/** Where a part is now. */
export function getPartPoint({ drop, startedAt }: FlyingPart): { point: Point3D; frame: number } {
  const [x, y] = getPosition(player);

  return getDropState(drop, clock.now - startedAt, { x, y }, isCalm());
}

/** Takes away the barricade after a chamber, so that the way to the next one is open. */
function openBarricade({ barricade }: Chamber): void {
  for (const [type, x, y] of barricade) {
    const piece = room.furniture.find((furniture) => furniture.type === type && furniture.x === x && furniture.y === y);

    if (piece) {
      showEffect(piece, 'puff');
      removeFurniture(piece);
    }
  }

  const remaining = run.dungeon!.furniture.filter((piece) => !barricade.includes(piece));
  run.dungeon!.furniture = remaining;
  run.taken = getTakenSpots(run.dungeon!.tiles, remaining);
}

function clearChamber(): void {
  const chamber = getChamber(run.chamberIndex);
  completeTask();
  cheer();
  run.hits = 0;

  if (play.activity) {
    countHeldParts(play.activity);
  }

  if (chamber.isArena) {
    run.isDone = true;

    return;
  }

  openBarricade(chamber);
  run.chamberIndex++;
}

function findPlayerChamber(): number | null {
  const spot = getPlayerSpot();
  const index = run.dungeon?.chambers.findIndex((chamber) => isInArea(spot, chamber)) ?? -1;

  return index < 0 ? null : index;
}

/** Moves everything in the map forward in time. */
export function updateRun(seconds: number): void {
  if (!run.dungeon) {
    return;
  }

  const playerChamber = findPlayerChamber();
  run.playerChamber = playerChamber ?? run.playerChamber;

  if (playerChamber === run.chamberIndex && !run.isDone) {
    wakeUp(playerChamber);
  }

  for (const creature of run.creatures) {
    creature.age += seconds;
    creature.clock += seconds;

    if (isFriendly(creature)) {
      updateFriendlyCreature(creature, seconds);
    } else if (creature.state !== 'asleep') {
      updateWildCreature(creature, seconds);
    }
  }

  updateParts();
  updateTosses();
  const chamberCreatures = run.creatures.filter(({ chamber }) => chamber === run.chamberIndex);

  if (!run.isDone && chamberCreatures.length && chamberCreatures.every(isFriendly)) {
    clearChamber();
  }
}

/** Whether the player stands in the exit of a map that is done. */
export function isAtExit(): boolean {
  const spot = getPlayerSpot();
  const exit = run.dungeon?.exit;

  return run.isDone && spot.x === exit?.x && spot.y === exit.y;
}

function getReach({ isBig }: Creature): number {
  const { reach } = run.kind!;

  return isBig ? reach.big : reach.small;
}

function canReach(creature: Creature): boolean {
  return getDistance(getPlayerSpot(), getSpot(creature)) <= getReach(creature);
}

/** How many marks a creature still shows. The big one loses them one by one while it is being helped. */
function countMarks({ isBig, needsLeft, needsTotal }: Creature): number {
  return isBig ? Math.ceil((needsLeft / needsTotal) * run.kind!.bigMarks) : needsLeft;
}

/** How far a creature is helped, from 0 to 1. */
export function getHelpShare({ needsLeft, needsTotal }: Creature): number {
  return 1 - needsLeft / needsTotal;
}

function help(creature: Creature): void {
  creature.needsLeft--;
  const marks = countMarks(creature);
  const isMarkDone = marks < creature.marks;
  creature.marks = marks;
  playBlip(isMarkDone ? 660 : 520 + getHelpShare(creature) * 300, 0.06);

  if (isMarkDone) {
    dropParts(creature, PARTS_PER_MARK);
    cheer();
  }

  if (creature.needsLeft > 0) {
    // The big creature only jolts when it loses a mark, or it would never stop shaking while the player helps.
    if (isMarkDone) {
      creature.dazedLeft = creature.state === 'jolt' ? creature.dazedLeft : creature.timeLeft;
      setState(creature, 'jolt', JOLT_SECONDS);
    }

    return;
  }

  dropParts(creature, creature.isBig ? PARTS_WHEN_BIG_IS_HAPPY : PARTS_WHEN_HAPPY);
  creature.happyAt = clock.now;
  setState(creature, 'happy', HAPPY_SECONDS);
  showEffect(player, 'happy');
  limitHelpers();
}

/** Whether a creature takes help now: while it is dazed after it landed, or jolts from help. */
function isOpenToHelp(creature: Creature): boolean {
  return (creature.state === 'dazed' || creature.state === 'jolt') && creature.needsLeft > 0;
}

function canHelp(creature: Creature): boolean {
  return isOpenToHelp(creature) && !isStunned();
}

/** Helps a creature by hand, or tosses help to it, which counts if the creature still takes it when it gets there. */
function giveHelp(creature: Creature): void {
  if (!run.kind!.toss) {
    help(creature);

    return;
  }

  if (clock.now - run.lastTossAt < TOSS_GAP) {
    return;
  }

  const [x, y] = getPosition(player);
  run.lastTossAt = clock.now;
  run.tosses.push({ id: run.nextId++, creature, from: { x, y, z: TOSS_HEIGHT }, startedAt: clock.now });
  playBlip(392, 0.05);
}

/** Help that gets to a creature: it helps if the creature still takes it, and otherwise misses without a cost. */
function updateTosses(): void {
  const { toss } = run.kind!;

  run.tosses = run.tosses.filter(({ creature, startedAt }) => {
    if (!toss || clock.now - startedAt < toss.seconds) {
      return true;
    }

    if (run.creatures.includes(creature) && isOpenToHelp(creature)) {
      help(creature);
    } else {
      playBlip(196, 0.08);
    }

    return false;
  });
}

/** Where tossed help is now: x and y in tiles, z in pixels. It flies in an arc into the creature. */
export function getTossPoint({ creature, from, startedAt }: Toss): Point3D {
  const { seconds, heights } = run.kind!.toss!;
  const share = Math.min(1, (clock.now - startedAt) / seconds);
  const toHeight = creature.isBig ? heights.big : heights.small;

  return {
    x: from.x + (creature.x - from.x) * share,
    y: from.y + (creature.y - from.y) * share,
    z: from.z + (toHeight - from.z) * share + Math.sin(share * Math.PI) * TOSS_ARC,
  };
}

/** Helps a creature if it takes help and is close by, or else walks up to it. */
export function tapCreature(id: number): boolean {
  const creature = run.creatures.find((candidate) => candidate.id === id);

  if (!creature || !canBeTapped(creature)) {
    return false;
  }

  if (canReach(creature)) {
    if (canHelp(creature)) {
      giveHelp(creature);
    } else if (isStunned()) {
      playErrorBlip();
    }

    return true;
  }

  const spot = getSpot(creature);
  const reach = getReach(creature);
  const steps = measureSteps(run.taken, getPlayerSpot());
  let nearest: Point | null = null;

  for (let y = spot.y - reach; y <= spot.y + reach; y++) {
    for (let x = spot.x - reach; x <= spot.x + reach; x++) {
      const step = steps[y]?.[x];
      const isCloser = !nearest || step! < steps[nearest.y][nearest.x]!;

      if (step !== null && step !== undefined && (x !== spot.x || y !== spot.y) && isCloser) {
        nearest = { x, y };
      }
    }
  }

  if (nearest) {
    walkTo(player, nearest.x, nearest.y, {
      onArrive: () => {
        if (canReach(creature) && canHelp(creature)) {
          giveHelp(creature);
        }
      },
    });
  }

  return true;
}

export interface ShownWarning {
  tile: Point;
  fill: number;
}

/** Every spot where a creature is going to land, and how full it is. */
export function listWarnings(): ShownWarning[] {
  return run.creatures.flatMap(({ attack }) => {
    if (!attack) {
      return [];
    }

    const progress = Math.min(1, attack.age / attack.seconds);

    return attack.shapes.flatMap(({ spots, outerRing }) =>
      spots.map(({ tile, ring }) => ({ tile, fill: getSpotFill(progress, ring, outerRing) })),
    );
  });
}

/** The creatures that matter now: those of the chamber with the player, which the view has to show. */
export function listAwakeCreatures(): Creature[] {
  return run.creatures.filter(({ chamber, state }) => chamber === run.chamberIndex && state !== 'asleep');
}
