import { pickRandom } from '../../random';
import { playBlip } from '../../sound';
import type { Point } from '../../types';
import { type EaseRange, pickByEase } from '../level';

// The rules of the arcade game: visitors from space march down, and a rocket shoots stars at them. Everything is in
// pixels of the screen, and positions are the middle of something. Nothing can be lost: visitors who get all the way
// down go back up, and those who are gone stay away.

export const SCREEN = { width: 176, height: 128 };

export const VISITOR = { width: 11, height: 8 };
export const ROCKET = { width: 11, height: 10 };
export const ROCKET_Y = SCREEN.height - 11;

/** Who is in a fleet, with a # for every visitor. All fleets are as large, because each earns the same. */
const FORMATIONS = [
  ['#####', '#####', '.###.'],
  ['##.##', '#####', '##.##'],
  ['.###.', '#####', '#####'],
  ['#.#.#', '#####', '#####'],
];
const FLEET_SIZE = 13;

const COLUMN_COUNT = 5;
const COLUMN_WIDTH = 20;
const ROW_HEIGHT = 14;

/** Where the first row of a fleet starts to march, and how fast it gets there. */
const FLEET_TOP = 16;
const FLEET_SPEED = 90;
const SIDE_MARGIN = 10;

/** Visitors march in steps. They take them faster when there are fewer of them. */
const STEP_WIDTH = 3;
const STEP_HEIGHT = 5;
const STEP_SECONDS: EaseRange = { veryHard: 0.17, hard: 0.3, easy: 0.5 };
const FASTEST_STEP = 0.35;

const ROCKET_SPEED = 280;

const SHOT_SPEED = 190;
const SHOT_PAUSE_SECONDS = 0.16;
const MAXIMUM_SHOTS = 3;

/** How far next to a visitor a star still counts. */
const SHOT_MARGIN: EaseRange = { veryHard: 0, hard: 1, easy: 4 };

/** The blobs that visitors drop. */
const BLOB_SPEED: EaseRange = { veryHard: 105, hard: 68, easy: 38 };
const BLOB_PAUSE_SECONDS: EaseRange = { veryHard: 0.4, hard: 0.9, easy: 2.8 };

/** How long the rocket can't do anything after a hit, and how long nothing can hit it. */
const DIZZY_SECONDS = 0.9;
const SAFE_SECONDS = 2;

/** How long a visitor takes to fly off the screen, on their way home. */
export const DEPARTURE_SECONDS = 0.6;
const CLEARED_SECONDS = 1.3;

/** Short enough for nothing to skip over something else. */
const STEP_OF_TIME = 1 / 60;

interface Visitor {
  column: number;
  row: number;
}

/** A visitor on their way home, from where the star reached them. */
interface Departure extends Point {
  look: number;
  seconds: number;
}

export interface Visit {
  /** It waits for the player before the first fleet. */
  phase: 'ready' | 'playing' | 'cleared';
  /** Since the phase started. */
  seconds: number;
  /** How many fleets there were before this one. */
  fleetNumber: number;
  visitors: Visitor[];
  /** The middle of the first place in the first row. */
  fleet: Point;
  direction: 1 | -1;
  /** On its way to where it starts to march, from outside of the screen or from all the way down. */
  isFlying: boolean;
  stepCount: number;
  secondsUntilStep: number;
  secondsUntilBlob: number;
  rocketX: number;
  targetX: number;
  secondsSinceShot: number;
  secondsSinceHit: number;
  shots: Point[];
  blobs: Point[];
  departures: Departure[];
}

/** Something that went well or wrong for the player. */
export type VisitEvent = 'cleared' | 'hit' | 'landed';

function createFleet(fleetNumber: number): Pick<Visit, 'visitors' | 'fleet' | 'direction' | 'isFlying'> {
  const rows = FORMATIONS[fleetNumber % FORMATIONS.length];
  const visitors = rows.flatMap((text, row) =>
    [...text].flatMap((letter, column) => (letter === '#' ? [{ column, row }] : [])),
  );
  const x = (SCREEN.width - (COLUMN_COUNT - 1) * COLUMN_WIDTH) / 2;

  return { visitors, fleet: { x, y: -rows.length * ROW_HEIGHT }, direction: 1, isFlying: true };
}

export function createVisit(): Visit {
  return {
    phase: 'ready',
    seconds: 0,
    fleetNumber: 0,
    ...createFleet(0),
    stepCount: 0,
    secondsUntilStep: 0,
    secondsUntilBlob: 1,
    rocketX: SCREEN.width / 2,
    targetX: SCREEN.width / 2,
    secondsSinceShot: Infinity,
    secondsSinceHit: Infinity,
    shots: [],
    blobs: [],
    departures: [],
  };
}

function enterPhase(visit: Visit, phase: Visit['phase']): void {
  Object.assign(visit, { phase, seconds: 0 });
}

export function getVisitorPosition({ fleet }: Visit, { column, row }: Visitor): Point {
  return { x: fleet.x + column * COLUMN_WIDTH, y: fleet.y + row * ROW_HEIGHT };
}

/** Which shape and colour a visitor has. Each row of a fleet looks alike. */
export function getVisitorLook({ fleetNumber }: Visit, { row }: Visitor): number {
  return row + fleetNumber;
}

export function isDizzy({ secondsSinceHit }: Visit): boolean {
  return secondsSinceHit < DIZZY_SECONDS;
}

export function isSafe({ secondsSinceHit }: Visit): boolean {
  return secondsSinceHit < SAFE_SECONDS;
}

/** Sends the rocket to a place on the screen. */
export function aimAt(visit: Visit, x: number): void {
  visit.targetX = Math.max(ROCKET.width / 2, Math.min(SCREEN.width - ROCKET.width / 2, x));
}

/** What a click does: start, or shoot. */
export function press(visit: Visit): void {
  if (visit.phase === 'ready') {
    enterPhase(visit, 'playing');
  }

  const canShoot = visit.shots.length < MAXIMUM_SHOTS && visit.secondsSinceShot > SHOT_PAUSE_SECONDS;

  if (visit.phase === 'playing' && canShoot && !isDizzy(visit)) {
    visit.shots.push({ x: visit.rocketX, y: ROCKET_Y - ROCKET.height / 2 });
    visit.secondsSinceShot = 0;
    playBlip(880, 0.05, 0.03);
  }
}

function moveTowards(value: number, target: number, distance: number): number {
  return value < target ? Math.min(target, value + distance) : Math.max(target, value - distance);
}

function flyFleet(visit: Visit, seconds: number): void {
  visit.fleet.y = moveTowards(visit.fleet.y, FLEET_TOP, FLEET_SPEED * seconds);
  visit.isFlying = visit.fleet.y !== FLEET_TOP;
}

/** Takes one step to the side, or down and the other way at the edge of the screen. */
function stepFleet(visit: Visit): void {
  const { fleet, direction, visitors } = visit;
  const nextColumns = visitors.map((visitor) => getVisitorPosition(visit, visitor).x + direction * STEP_WIDTH);
  const isAtEdge = nextColumns.some((x) => x < SIDE_MARGIN || x > SCREEN.width - SIDE_MARGIN);

  if (isAtEdge) {
    fleet.y += STEP_HEIGHT;
    visit.direction = direction === 1 ? -1 : 1;
  } else {
    fleet.x += direction * STEP_WIDTH;
  }

  visit.stepCount++;
  playBlip([98, 87, 82, 73][visit.stepCount % 4], 0.05, 0.025);
}

function isAllTheWayDown(visit: Visit): boolean {
  const lowest = Math.max(...visit.visitors.map((visitor) => getVisitorPosition(visit, visitor).y));

  return lowest + VISITOR.height / 2 > ROCKET_Y - ROCKET.height;
}

/** Marches on. Returns whether the visitors got all the way down, after which they fly back up. */
function marchFleet(visit: Visit, ease: number, seconds: number): boolean {
  visit.secondsUntilStep -= seconds;

  if (visit.secondsUntilStep > 0) {
    return false;
  }

  const speedFactor = FASTEST_STEP + (1 - FASTEST_STEP) * (visit.visitors.length / FLEET_SIZE);
  visit.secondsUntilStep = pickByEase(STEP_SECONDS, ease) * speedFactor;
  stepFleet(visit);

  if (!isAllTheWayDown(visit)) {
    return false;
  }

  Object.assign(visit, { isFlying: true, blobs: [] });
  playBlip(196, 0.2);

  return true;
}

/** Only the lowest visitor of a column can drop something. */
function dropBlobs(visit: Visit, ease: number, seconds: number): void {
  visit.secondsUntilBlob -= seconds;

  if (visit.secondsUntilBlob > 0) {
    return;
  }

  const { column } = pickRandom(visit.visitors);
  const row = Math.max(...visit.visitors.filter((visitor) => visitor.column === column).map((visitor) => visitor.row));
  visit.blobs.push(getVisitorPosition(visit, { column, row }));
  visit.secondsUntilBlob = pickByEase(BLOB_PAUSE_SECONDS, ease) * (0.6 + Math.random() * 0.8);
}

function moveRocket(visit: Visit, seconds: number): void {
  visit.secondsSinceShot += seconds;
  visit.secondsSinceHit += seconds;

  if (!isDizzy(visit)) {
    visit.rocketX = moveTowards(visit.rocketX, visit.targetX, ROCKET_SPEED * seconds);
  }
}

function moveShots(visit: Visit, ease: number, seconds: number): void {
  const blobDistance = pickByEase(BLOB_SPEED, ease) * seconds;
  visit.shots = visit.shots.map(({ x, y }) => ({ x, y: y - SHOT_SPEED * seconds })).filter(({ y }) => y > 0);
  visit.blobs = visit.blobs.map(({ x, y }) => ({ x, y: y + blobDistance })).filter(({ y }) => y < SCREEN.height);
}

function updateDepartures(visit: Visit, seconds: number): void {
  visit.departures = visit.departures
    .map((departure) => ({ ...departure, seconds: departure.seconds + seconds }))
    .filter((departure) => departure.seconds < DEPARTURE_SECONDS);
}

function isTouching(first: Point, second: Point, distanceX: number, distanceY: number): boolean {
  return Math.abs(first.x - second.x) <= distanceX && Math.abs(first.y - second.y) <= distanceY;
}

/** Sends away every visitor that a star reaches. The star is gone as well. */
function hitVisitors(visit: Visit, ease: number): void {
  const distanceX = VISITOR.width / 2 + pickByEase(SHOT_MARGIN, ease);

  visit.shots = visit.shots.filter((shot) => {
    const visitor = visit.visitors.find((candidate) =>
      isTouching(getVisitorPosition(visit, candidate), shot, distanceX, VISITOR.height / 2),
    );

    if (visitor) {
      visit.visitors = visit.visitors.filter((other) => other !== visitor);
      visit.departures.push({
        ...getVisitorPosition(visit, visitor),
        look: getVisitorLook(visit, visitor),
        seconds: 0,
      });
      playBlip(520, 0.07);
    }

    return !visitor;
  });
}

/** Makes the rocket dizzy if a blob touches it. Returns whether one did. */
function hitRocket(visit: Visit): boolean {
  const rocket = { x: visit.rocketX, y: ROCKET_Y };
  const isHit = !isSafe(visit) && visit.blobs.some((blob) => isTouching(blob, rocket, ROCKET.width / 2, 5));

  if (isHit) {
    Object.assign(visit, { blobs: [], secondsSinceHit: 0 });
    playBlip(165, 0.18);
  }

  return isHit;
}

/** Returns whether the visitors got all the way down. */
function updateFleet(visit: Visit, ease: number, seconds: number): boolean {
  if (visit.isFlying) {
    flyFleet(visit, seconds);

    return false;
  }

  dropBlobs(visit, ease, seconds);

  return marchFleet(visit, ease, seconds);
}

function updatePlaying(visit: Visit, ease: number, seconds: number): VisitEvent | null {
  moveShots(visit, ease, seconds);
  hitVisitors(visit, ease);

  if (!visit.visitors.length) {
    Object.assign(visit, { shots: [], blobs: [] });
    enterPhase(visit, 'cleared');

    return 'cleared';
  }

  const hasLanded = updateFleet(visit, ease, seconds);

  if (hitRocket(visit)) {
    return 'hit';
  }

  return hasLanded ? 'landed' : null;
}

function updateStep(visit: Visit, ease: number, seconds: number): VisitEvent | null {
  visit.seconds += seconds;
  moveRocket(visit, seconds);
  updateDepartures(visit, seconds);

  if (visit.phase === 'playing') {
    return updatePlaying(visit, ease, seconds);
  }

  if (visit.phase === 'ready') {
    flyFleet(visit, seconds);
  } else if (visit.seconds > CLEARED_SECONDS) {
    visit.fleetNumber++;
    Object.assign(visit, createFleet(visit.fleetNumber));
    enterPhase(visit, 'playing');
  }

  return null;
}

/** Moves the game forward in time. Returns everything that went well or wrong for the player. */
export function updateVisit(visit: Visit, ease: number, seconds: number): VisitEvent[] {
  const stepCount = Math.ceil(seconds / STEP_OF_TIME);

  return Array.from({ length: stepCount }, () => updateStep(visit, ease, seconds / stepCount)).filter(
    (event) => event !== null,
  );
}
