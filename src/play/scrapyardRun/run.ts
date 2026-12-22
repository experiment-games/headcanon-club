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
import { MOST_BIG_LOOSE_BOLTS } from './bigRobot';
import { type Drop, getDropSeconds, getDropState, placeDrops } from './drops';
import { type Area, type Chamber, type Dungeon, getTakenSpots, isInArea, measureSteps } from './dungeon';
import { SPARE_PARTS, type SparePart } from './spareParts';
import type { BodyForm, TangledLook } from './tangledRobot';
import { getSpotFill, listSpotsInCircle, listSpotsInLine, type WarningSpot } from './warnings';

// The rules of a run through the scrapyard. The robots of a chamber wake up when the player comes in. They roam, warn
// where they are going to land with spots on the floor, and are dizzy for a moment after they land. That is when the
// player can tighten a loose bolt. A robot without loose bolts is happy, and goes to the track along the edge, where it
// follows the player without getting in the way. Being where a robot lands only pushes the player away, but after a few
// times the robots of the chamber get their wires crossed again and it starts over. What fell out stays.

/** How often the player can be where a robot lands before the chamber starts over. */
export const HITS_TO_LOSE = 3;

/** How long the player takes for a step that is diagonal, which is the slowest one. */
const SLOWEST_STEP_SECONDS = 0.39;

/** How long a child needs to see a warning and react to it, on top of the time to walk away. */
export const REACTION_SECONDS = 0.5;

const LEAP_SECONDS = 0.35;
const JOLT_SECONDS = 0.35;
const HAPPY_SECONDS = 1.2;
const CHEER_SECONDS = 1.4;
const ROBOT_STEP_SECONDS = 0.42;

/** How close helpers like to be to the player, and how far they stay away at least, counted in spots. */
const HELPER_DISTANCE = 4;
const HELPER_SPACE = 2;

/** How far from the player a robot may land when the spot of the player is claimed by another robot. */
const LANDING_REACH = 2;

/** How long a robot roams on when there was no room for it to land, in seconds. */
const RETRY_SECONDS = 0.6;

/** How far the player can be from a robot to tighten its bolts, counted in spots. */
const SMALL_REACH = 1;
const BIG_REACH = 2;

const PARTS_PER_BOLT = 1;
const PARTS_WHEN_FIXED = 2;
/** The big robot shakes out a whole pile at the end of a run. */
const PARTS_WHEN_BIG_IS_FIXED = 10;

/** How many parts build a piece from a blueprint. */
export const PARTS_PER_PIECE = 120;

/** Catching parts quickly one after another plays higher and higher notes. */
const CHAIN_NOTES = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
const CHAIN_ROOT = 72;
const CHAIN_PAUSE = 1.2;

/** How many points of a straight line are checked for each spot that it goes. */
const WAY_SAMPLES = 16;

/** At most this many robots follow the player. The others stay on the track of their own chamber. */
const MOST_HELPERS = 4;

/** The letter of the track in the tiles of the map. */
const TRACK = '=';

/**
 * How many chambers with little robots a run has at least. It can have one more. The arena of the big robot comes after
 * them.
 */
const CHAMBER_COUNTS: EaseRange = { veryHard: 6, hard: 5, medium: 4, easy: 3 };
/** How many robots a chamber of the usual size has. A smaller one has fewer, and a larger one more. */
const ROBOT_COUNTS: EaseRange = { veryHard: 4, hard: 3, easy: 2 };
const BOLT_COUNTS: EaseRange = { veryHard: 3, hard: 3, easy: 2 };
/** How many taps the big robot takes to fix, so that the end of a run feels like a real challenge. */
const BIG_REPAIR_COUNTS: EaseRange = { veryHard: 60, hard: 50, easy: 40 };
/** How long the player can't tighten bolts after a robot landed on them, in seconds. */
const STUN_SECONDS: EaseRange = { veryHard: 2.5, hard: 2, medium: 1.4, easy: 0.8 };
const WARNING_SECONDS: EaseRange = { veryHard: 1.1, hard: 1.5, easy: 2.6 };
const DIZZY_SECONDS: EaseRange = { veryHard: 1.8, hard: 2.6, easy: 5 };
const ROAM_SECONDS: EaseRange = { veryHard: 1.2, hard: 2, easy: 3.6 };
/** How far around the player a robot lands. 0 is the spot of the player alone. */
const HOP_RADII: EaseRange = { veryHard: 1, hard: 1, medium: 0.4, easy: 0 };
const ZOOM_LENGTHS: EaseRange = { veryHard: 5, hard: 4, easy: 2 };
const STOMP_RADII: EaseRange = { veryHard: 3, hard: 2, easy: 1 };
/** Single spots around the player while the big robot stomps. */
const SPARK_COUNTS: EaseRange = { veryHard: 4, hard: 2, easy: 0 };

export type RobotState = 'asleep' | 'roam' | 'windUp' | 'leap' | 'dizzy' | 'jolt' | 'happy' | 'follow' | 'stay';

/** Spots that fill up together, from their outer ring to the middle. */
interface WarningShape {
  spots: WarningSpot[];
  outerRing: number;
}

interface Attack {
  shapes: WarningShape[];
  /** Where the robot lands. */
  landing: Point;
  seconds: number;
  /** How far along it is, in seconds. */
  age: number;
}

export interface Robot {
  /** Also the id of its figure. */
  id: number;
  isBig: boolean;
  look: TangledLook;
  /** The index of the chamber that it belongs to, and where it stays while its wires are crossed. */
  chamber: number;
  /** Like the position of a character, so whole numbers are the middle of a spot. */
  x: number;
  y: number;
  facing: number;
  looseBolts: number;
  /** How many taps it still takes to fix, and took at first. For a little robot, that is a tap for every bolt. */
  repairsLeft: number;
  repairsNeeded: number;
  state: RobotState;
  /** Seconds until the state changes, if it changes by itself. */
  timeLeft: number;
  /** What is left of being dizzy while a bolt is tightened. */
  dizzyLeft: number;
  /** Where it walks to, one spot after another. */
  path: Point[];
  attack: Attack | null;
  /** Where it leaps from. */
  leapStart: Point;
  /** Seconds since it started doing what it does now, for its animation. */
  age: number;
  /** Seconds since it was made, so that robots don't move at the same time. */
  clock: number;
  /** When it was fixed, so that the ones that were fixed last follow the player. */
  fixedAt: number;
}

/** A part on its way to the player. */
export interface FlyingPart {
  id: number;
  part: SparePart;
  drop: Drop;
  startedAt: number;
}

interface Settings {
  robotCount: number;
  boltCount: number;
  bigRepairCount: number;
  stunSeconds: number;
  warningSeconds: number;
  dizzySeconds: number;
  roamSeconds: number;
  hopRadius: number;
  zoomLength: number;
  stompRadius: number;
  sparkCount: number;
}

export const run = {
  dungeon: null as Dungeon | null,
  /** Which spots are taken, as [y][x]. Barricades are taken until they are gone. */
  taken: [] as boolean[][],
  robots: [] as Robot[],
  /** The chamber whose robots are next. All chambers before it are done. */
  chamberIndex: 0,
  /** The chamber that the player was in last. They can be in a corridor too. */
  playerChamber: 0,
  hits: 0,
  /** Whether the big robot is happy, so that the exit is open. */
  isDone: false,
  parts: [] as FlyingPart[],
  /** How many parts were caught in a row, and when the last one was. */
  chain: { count: 0, lastAt: -Infinity },
  nextId: 1,
  /** How many parts the player caught in this run. */
  caughtCount: 0,
  /** Until when the helpers cheer, in the time of the clock. */
  cheerUntil: -Infinity,
  /** Until when the player is dizzy after a robot landed on them, and can't tighten bolts. */
  stunnedUntil: -Infinity,
  /** How long that is in all, for what the player sees of it. */
  stunSeconds: 0,
  /** When the player caught the last part. */
  lastCatchAt: -Infinity,
  /**
   * Parts that would finish a piece while robots are still busy. They count once the chamber is done, because the card of
   * a new piece covers part of the screen.
   */
  heldParts: 0,
};

const BODIES: BodyForm[] = ['can', 'box', 'ball'];
const PAINTS = ['#2fa59a', '#e4503f', '#f8ecd2', '#7b6fd0', '#5ec8ff', '#9fd356'];
const TRIMS = ['#e0a63c', '#a3abc4', '#d97a4a', '#f7d583'];
const LENSES = ['#bfefff', '#ffe27a', '#9fe7c4', '#ffc2e0'];

const keyOf = ({ x, y }: Point) => `${x},${y}`;

function getSpot({ x, y }: Point): Point {
  return { x: Math.round(x), y: Math.round(y) };
}

function createLook(): TangledLook {
  return { body: pickRandom(BODIES), paint: pickRandom(PAINTS), trim: pickRandom(TRIMS), lens: pickRandom(LENSES) };
}

function getSettings(): Settings {
  const ease = getCurrentEase();
  const pick = (range: EaseRange) => pickByEase(range, ease);

  return {
    robotCount: Math.round(pick(ROBOT_COUNTS)),
    boltCount: Math.round(pick(BOLT_COUNTS)),
    bigRepairCount: Math.round(pick(BIG_REPAIR_COUNTS)),
    stunSeconds: pick(STUN_SECONDS),
    warningSeconds: pick(WARNING_SECONDS),
    dizzySeconds: pick(DIZZY_SECONDS),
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

/** How many robots a chamber of the usual size has at the current level. */
export function countRobots(): number {
  return getSettings().robotCount;
}

function getChamber(index: number): Chamber {
  return run.dungeon!.chambers[index];
}

function createRobot(start: Point, chamber: number, isBig: boolean, repairs: number): Robot {
  return {
    id: run.nextId++,
    isBig,
    look: createLook(),
    chamber,
    x: start.x,
    y: start.y,
    facing: randomBelow(8),
    looseBolts: isBig ? MOST_BIG_LOOSE_BOLTS : repairs,
    repairsLeft: repairs,
    repairsNeeded: repairs,
    state: 'asleep',
    timeLeft: 0,
    dizzyLeft: 0,
    path: [],
    attack: null,
    leapStart: start,
    age: 0,
    clock: Math.random() * 10,
    fixedAt: 0,
  };
}

/** Robots with their wires crossed where a chamber starts, asleep until the player comes in. */
function createChamberRobots(index: number): Robot[] {
  const { boltCount, bigRepairCount } = getSettings();
  const { robotStarts, isArena } = getChamber(index);

  return robotStarts.map((start) => createRobot(start, index, isArena, isArena ? bigRepairCount : boltCount));
}

/** Starts a run through a map, which is the current room. */
export function startDungeon(dungeon: Dungeon): void {
  Object.assign(run, {
    dungeon,
    taken: getTakenSpots(dungeon.shape.tiles, dungeon.furniture),
    chamberIndex: 0,
    playerChamber: 0,
    hits: 0,
    isDone: false,
  });
  run.robots = dungeon.chambers.flatMap((_chamber, index) => createChamberRobots(index));
}

/** Starts a new run, without helpers. */
export function resetRun(): void {
  Object.assign(run, {
    dungeon: null,
    taken: [],
    robots: [],
    chamberIndex: 0,
    playerChamber: 0,
    hits: 0,
    isDone: false,
    parts: [],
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
  return run.dungeon?.shape.tiles[y]?.[x] === TRACK;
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
 * The spots that other robots stand on, walk to, land on or warn about. Every robot keeps to spots of its own, so that
 * two of them are never on top of each other, where the player couldn't reach the one behind.
 */
function listClaimedSpots(except: Robot): Set<string> {
  const claimed = new Set<string>();

  for (const robot of run.robots) {
    if (robot === except) {
      continue;
    }

    claimed.add(keyOf(getSpot(robot)));
    const goal = robot.path.at(-1);

    if (goal) {
      claimed.add(keyOf(goal));
    }

    if (robot.attack) {
      claimed.add(keyOf(robot.attack.landing));
      robot.attack.shapes.forEach(({ spots }) => spots.forEach(({ tile }) => claimed.add(keyOf(tile))));
    }
  }

  return claimed;
}

/** Whether a robot can go to a spot: inside its area, and not claimed by another robot. */
function isOpenFor(spot: Point, claimed: Set<string>, area: Area): boolean {
  return isFree(spot) && isInArea(spot, area) && !claimed.has(keyOf(spot));
}

/**
 * Whether something that goes in a straight line from one spot to another stays above its area all the way. A room
 * can have a part cut away, which a robot doesn't cross.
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
 * The spot nearest to a target in an area that nobody else claims and that a robot can leap to in a straight line, or
 * null if there is none close by.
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
function planHop(robot: Robot, settings: Settings, claimed: Set<string>): Attack | null {
  const area = getChamber(robot.chamber);
  const landing = findLanding(getSpot(robot), getPlayerSpot(), claimed, area);

  if (!landing) {
    return null;
  }

  const spots = keepOpenSpots(listSpotsInCircle(landing, settings.hopRadius), claimed, area);
  const shapes = [{ spots, outerRing: settings.hopRadius }];

  return { shapes, landing, seconds: getFairSeconds(shapes, settings.warningSeconds), age: 0 };
}

/** Zooms in a straight line towards the player, until something or another robot is in the way. */
function planZoom(robot: Robot, settings: Settings, claimed: Set<string>): Attack | null {
  const area = getChamber(robot.chamber);
  const target = getPlayerSpot();
  const step = { x: Math.sign(target.x - robot.x), y: Math.sign(target.y - robot.y) };

  // The player is right where the robot is, so there is no way to zoom.
  if (!step.x && !step.y) {
    return null;
  }

  const start = getSpot(robot);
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
function planStomp(robot: Robot, settings: Settings): Attack {
  const area = getChamber(robot.chamber);
  const nobody = new Set<string>();
  const stomp = {
    spots: keepOpenSpots(listSpotsInCircle(robot, settings.stompRadius), nobody, area),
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

  return { shapes, landing: robot, seconds: getFairSeconds(shapes, settings.warningSeconds), age: 0 };
}

/** What the robot is going to do, or null if every spot near the player is claimed by others for now. */
function planAttack(robot: Robot): Attack | null {
  const settings = getSettings();

  if (robot.isBig) {
    return planStomp(robot, settings);
  }

  const claimed = listClaimedSpots(robot);
  const zoom = Math.random() < 0.5 ? planZoom(robot, settings, claimed) : null;

  return zoom ?? planHop(robot, settings, claimed);
}

function setState(robot: Robot, state: RobotState, timeLeft = 0): void {
  Object.assign(robot, { state, timeLeft, age: 0 });
}

/** Walks to a spot of its chamber near the player that no other robot claims. */
function roamNearPlayer(robot: Robot): void {
  const claimed = listClaimedSpots(robot);
  const area = getChamber(robot.chamber);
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
    const path = findPath(getSpot(robot), pickRandom(options)) ?? [];

    // A robot keeps to its own chamber, also on the way.
    robot.path = path.every((spot) => isInArea(spot, area)) ? path : [];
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
function pickHelperSpot(robot: Robot): Point | null {
  const claimed = listClaimedSpots(robot);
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
function walkAlong(robot: Robot, seconds: number): void {
  const next = robot.path[0];

  if (!next) {
    robot.x = Math.round(robot.x);
    robot.y = Math.round(robot.y);

    return;
  }

  const deltaX = next.x - robot.x;
  const deltaY = next.y - robot.y;
  const distance = Math.hypot(deltaX, deltaY);
  const reach = seconds / ROBOT_STEP_SECONDS;

  if (distance) {
    robot.facing = getFacing(Math.sign(deltaX), Math.sign(deltaY));
  }

  if (distance <= reach) {
    Object.assign(robot, { x: next.x, y: next.y });
    robot.path.shift();
  } else {
    robot.x += (deltaX / distance) * reach;
    robot.y += (deltaY / distance) * reach;
  }
}

function faceTowards(robot: Robot, target: Point): void {
  const deltaX = Math.sign(target.x - robot.x);
  const deltaY = Math.sign(target.y - robot.y);

  if (deltaX || deltaY) {
    robot.facing = getFacing(deltaX, deltaY);
  }
}

/** The free spot nearest to the player that isn't in a warning, to push them to. */
function findSafeSpot(spots: Point[]): Point | null {
  const unsafe = new Set(spots.map(keyOf));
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

/** Wakes the robots of a chamber, which start to roam. */
function wakeUp(index: number): void {
  for (const robot of run.robots) {
    if (robot.chamber === index && robot.state === 'asleep') {
      setState(robot, 'roam', getSettings().roamSeconds * (0.6 + Math.random() * 0.8));
    }
  }
}

/** Gives the robots of the current chamber their crossed wires back, and puts the player where they came in. */
function startChamberOver(): void {
  const index = run.chamberIndex;
  showEffect(player, 'spiral');
  playBlip(220, 0.2);
  run.hits = 0;
  run.robots = [...run.robots.filter(({ chamber }) => chamber !== index), ...createChamberRobots(index)];
  stopMoving(player);
  leapTo(player, getChamber(index).entrance);
  wakeUp(index);
}

/** Whether the player is still dizzy from a robot that landed on them. */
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

/** The robot lands: whoever is in a warning is pushed away. */
function land(robot: Robot): void {
  const spots = robot.attack!.shapes.flatMap(({ spots: shapeSpots }) => shapeSpots.map(({ tile }) => tile));
  const playerSpot = getPlayerSpot();
  Object.assign(robot, { x: robot.attack!.landing.x, y: robot.attack!.landing.y, attack: null });
  setState(robot, 'dizzy', getSettings().dizzySeconds);

  if (spots.some(({ x, y }) => x === playerSpot.x && y === playerSpot.y)) {
    hitPlayer(spots);
  }
}

/** Warns where it is going to land, or roams on for a moment if there is no room for it near the player. */
function startAttack(robot: Robot): void {
  const attack = planAttack(robot);

  if (!attack) {
    robot.timeLeft = RETRY_SECONDS;

    return;
  }

  robot.attack = attack;
  robot.leapStart = { x: robot.x, y: robot.y };
  faceTowards(robot, attack.landing);
  setState(robot, 'windUp', attack.seconds - LEAP_SECONDS);
}

function updateWildRobot(robot: Robot, seconds: number): void {
  robot.timeLeft -= seconds;

  switch (robot.state) {
    case 'roam':
      walkAlong(robot, seconds);

      // Standing still, it keeps an eye on the player. The big robot never walks, so it would face anywhere.
      if (!robot.path.length) {
        faceTowards(robot, getPlayerSpot());
      }

      if (!robot.path.length && robot.timeLeft <= 0) {
        startAttack(robot);
      } else if (!robot.path.length && !robot.isBig) {
        roamNearPlayer(robot);
      }

      break;
    case 'windUp':
      robot.attack!.age += seconds;

      if (robot.timeLeft <= 0) {
        setState(robot, 'leap', LEAP_SECONDS);
      }

      break;
    case 'leap': {
      robot.attack!.age += seconds;
      const share = Math.min(1, 1 - robot.timeLeft / LEAP_SECONDS);
      const { landing } = robot.attack!;
      robot.x = robot.leapStart.x + (landing.x - robot.leapStart.x) * share;
      robot.y = robot.leapStart.y + (landing.y - robot.leapStart.y) * share;

      if (robot.timeLeft <= 0) {
        land(robot);
      }

      break;
    }
    case 'dizzy':
      if (robot.timeLeft <= 0) {
        setState(robot, 'roam', getSettings().roamSeconds);
      }

      break;
    case 'jolt':
      if (robot.timeLeft <= 0) {
        setState(robot, 'dizzy', robot.dizzyLeft);
      }

      break;
    default:
      break;
  }
}

/** Goes to the track first, and from there to a spot of it near the player when they are far away. */
function moveHelper(robot: Robot): void {
  const spot = getSpot(robot);
  const playerSpot = getPlayerSpot();
  const isTooFar = getDistance(spot, playerSpot) > HELPER_DISTANCE;
  const isTooClose = getDistance(spot, playerSpot) < HELPER_SPACE;

  if (!isTrack(spot) || isTooFar || isTooClose) {
    const goal = pickHelperSpot(robot);

    if (goal) {
      robot.path = (isTrack(spot) ? findTrackPath(spot, goal) : findPath(spot, goal)) ?? [];
    }
  }
}

function updateFriendlyRobot(robot: Robot, seconds: number): void {
  robot.timeLeft -= seconds;

  if (robot.state === 'happy' && robot.timeLeft <= 0) {
    setState(robot, 'follow');
  }

  if (robot.state === 'follow' || robot.state === 'stay') {
    walkAlong(robot, seconds);
  }

  if (robot.state === 'follow' && !robot.path.length) {
    moveHelper(robot);
  }

  if (robot.state === 'stay' && !robot.path.length && !isTrack(getSpot(robot))) {
    const goal = pickHelperSpot(robot);
    robot.path = goal ? (findPath(getSpot(robot), goal) ?? []) : [];
  }

  if (!robot.path.length && robot.state !== 'happy') {
    faceTowards(robot, getPlayerSpot());
  }
}

export function isFriendly({ state }: Robot): boolean {
  return state === 'happy' || state === 'follow' || state === 'stay';
}

/** Whether a tap on a robot does something. A tap on any other goes through it, to what is behind. */
export function canBeTapped(robot: Robot): boolean {
  return !isFriendly(robot) && robot.state !== 'asleep';
}

/** Whether a robot that was fixed is cheering for the player right now. */
export function isCheering(robot: Robot): boolean {
  return isFriendly(robot) && !robot.path.length && clock.now < run.cheerUntil;
}

function cheer(): void {
  run.cheerUntil = clock.now + CHEER_SECONDS;
}

/** Only the robots that were fixed last follow the player. The others stay where they are, on their track. */
function limitHelpers(): void {
  const helpers = run.robots
    .filter(({ state, isBig }) => !isBig && (state === 'follow' || state === 'happy'))
    .sort((first, second) => second.fixedAt - first.fixedAt);

  for (const helper of helpers.slice(MOST_HELPERS)) {
    setState(helper, 'stay');
    helper.path = [];
  }
}

/** Parts fly out around a robot. */
function dropParts(robot: Robot, count: number): void {
  const from: Point3D = { x: robot.x, y: robot.y, z: robot.isBig ? 24 : 12 };

  placeDrops(from, count, Math.random() * Math.PI * 2).forEach((drop) => {
    run.parts.push({ id: run.nextId++, part: pickRandom(SPARE_PARTS), drop, startedAt: clock.now });
  });
}

/** Whether robots of the chamber with the player are still awake with their wires crossed. */
function isBusy(): boolean {
  return !run.isDone && run.robots.some((robot) => robot.chamber === run.chamberIndex && canBeTapped(robot));
}

/** Counts a part towards the blueprint, unless it would finish the piece while robots are busy. */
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
  run.taken = getTakenSpots(run.dungeon!.shape.tiles, remaining);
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

  for (const robot of run.robots) {
    robot.age += seconds;
    robot.clock += seconds;

    if (isFriendly(robot)) {
      updateFriendlyRobot(robot, seconds);
    } else if (robot.state !== 'asleep') {
      updateWildRobot(robot, seconds);
    }
  }

  updateParts();
  const chamberRobots = run.robots.filter(({ chamber }) => chamber === run.chamberIndex);

  if (!run.isDone && chamberRobots.length && chamberRobots.every(isFriendly)) {
    clearChamber();
  }
}

/** Whether the player stands in the exit of a map that is done. */
export function isAtExit(): boolean {
  const spot = getPlayerSpot();
  const exit = run.dungeon?.exit;

  return run.isDone && spot.x === exit?.x && spot.y === exit.y;
}

function canReach(robot: Robot): boolean {
  return getDistance(getPlayerSpot(), getSpot(robot)) <= (robot.isBig ? BIG_REACH : SMALL_REACH);
}

/** How many bolts are still loose, which the big robot loses one by one while it is being fixed. */
function countLooseBolts({ isBig, repairsLeft, repairsNeeded }: Robot): number {
  return isBig ? Math.ceil((repairsLeft / repairsNeeded) * MOST_BIG_LOOSE_BOLTS) : repairsLeft;
}

/** How far a robot is fixed, from 0 to 1. */
export function getRepairShare({ repairsLeft, repairsNeeded }: Robot): number {
  return 1 - repairsLeft / repairsNeeded;
}

function tighten(robot: Robot): void {
  robot.repairsLeft--;
  const looseBolts = countLooseBolts(robot);
  const isBoltDone = looseBolts < robot.looseBolts;
  robot.looseBolts = looseBolts;
  playBlip(isBoltDone ? 660 : 520 + getRepairShare(robot) * 300, 0.06);

  if (isBoltDone) {
    dropParts(robot, PARTS_PER_BOLT);
    cheer();
  }

  if (robot.repairsLeft > 0) {
    // The big robot only jolts when a bolt comes out, or it would never stop shaking while the player taps.
    if (isBoltDone) {
      robot.dizzyLeft = robot.state === 'jolt' ? robot.dizzyLeft : robot.timeLeft;
      setState(robot, 'jolt', JOLT_SECONDS);
    }

    return;
  }

  dropParts(robot, robot.isBig ? PARTS_WHEN_BIG_IS_FIXED : PARTS_WHEN_FIXED);
  robot.fixedAt = clock.now;
  setState(robot, 'happy', HAPPY_SECONDS);
  showEffect(player, 'happy');
  limitHelpers();
}

function canTighten(robot: Robot): boolean {
  return (robot.state === 'dizzy' || robot.state === 'jolt') && robot.repairsLeft > 0 && !isStunned();
}

/** Tightens a bolt if the robot is dizzy and close by, or else walks up to it. */
export function tapRobot(id: number): boolean {
  const robot = run.robots.find((candidate) => candidate.id === id);

  if (!robot || !canBeTapped(robot)) {
    return false;
  }

  if (canReach(robot)) {
    if (canTighten(robot)) {
      tighten(robot);
    } else if (isStunned()) {
      playErrorBlip();
    }

    return true;
  }

  const spot = getSpot(robot);
  const reach = robot.isBig ? BIG_REACH : SMALL_REACH;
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
        if (canReach(robot) && canTighten(robot)) {
          tighten(robot);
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

/** Every spot where a robot is going to land, and how full it is. */
export function listWarnings(): ShownWarning[] {
  return run.robots.flatMap(({ attack }) => {
    if (!attack) {
      return [];
    }

    const progress = Math.min(1, attack.age / attack.seconds);

    return attack.shapes.flatMap(({ spots, outerRing }) =>
      spots.map(({ tile, ring }) => ({ tile, fill: getSpotFill(progress, ring, outerRing) })),
    );
  });
}

/** The robots that matter now: those of the chamber with the player, which the view has to show. */
export function listAwakeRobots(): Robot[] {
  return run.robots.filter(({ chamber, state }) => chamber === run.chamberIndex && state !== 'asleep');
}
