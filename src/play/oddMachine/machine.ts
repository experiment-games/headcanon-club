import type { Area } from '../../drawing/paint';
import type { Point } from '../../types';
import type { Level } from '../level';
import { type Card, countEnds, createCard, createPuzzle, type Hop, type Part, PARTS, type Puzzle, run } from './puzzle';

// The machine from up close. Its lever is on the left, then come the places for its parts, and what they set off is on the
// right, next to the card. Positions are in low-resolution pixels, with 0,0 in the middle of the picture.

export const PICTURE: Area = { left: -136, top: -84, width: 272, height: 168 };
export const FOCUS: Area = { left: -130, top: -78, width: 260, height: 156 };

/** Half the size of what the player can touch. */
export const SLOT_REACH = 15;
export const LEVER_REACH = 18;

export const LEVER: Point = { x: -110, y: 6 };

/** Where the things at the end are, and where their row of the card starts. */
export const END_X = 18;
export const CARD = { left: 35, cellWidth: 15, cellHeight: 24 };

const FIRST_SLOT_X = -68;
const SLOT_STEP = 44;
const END_STEP = 44;

/** How long a spark is in a wire and in an hourglass, and how long nothing happens before the next pull. */
export const HOP_SECONDS = 0.22;
const WAIT_SECONDS = 0.4;
const PAUSE_SECONDS = 0.3;

/** How long the player sees what went wrong, or that it works. */
const WRONG_SECONDS = 1.6;
const DONE_SECONDS = 2.2;

export type MachineEvent = 'pull' | 'ring' | 'solved' | 'missed' | 'next';

interface Test {
  /** Where the sparks go, for every pull. */
  pulls: Hop[][];
  card: Card;
  pull: number;
  /** Since this pull started. */
  seconds: number;
  /** Null while it goes on. */
  result: 'solved' | 'missed' | null;
  resultSeconds: number;
}

export interface Machine {
  isStarted: boolean;
  puzzle: Puzzle;
  /** What has to happen. */
  card: Card;
  /** What is in every place now. Null where nothing is yet. */
  parts: (Part | null)[];
  pointer: Point;
  test: Test | null;
}

function fillIn({ solution, missing }: Puzzle): (Part | null)[] {
  return solution.map((part, i) => (missing.includes(i) ? null : part));
}

export function createMachine(level: Level): Machine {
  const puzzle = createPuzzle(level);

  return {
    isStarted: false,
    puzzle,
    card: createCard(puzzle.plan, puzzle.solution),
    parts: fillIn(puzzle),
    pointer: { x: FIRST_SLOT_X, y: FOCUS.top + FOCUS.height - 12 },
    test: null,
  };
}

export function getEndPlace({ plan }: Puzzle, end: number): Point {
  return { x: END_X, y: Math.round((end - (countEnds(plan) - 1) / 2) * END_STEP) + 6 };
}

function getDepth({ plan }: Puzzle, slot: number): number {
  const parent = plan.findIndex(({ slots }) => slots.includes(slot));

  return parent < 0 ? 0 : 1 + getDepth({ plan } as Puzzle, parent);
}

/** A place is halfway between everything that its wires go to. */
export function getSlotPlace(puzzle: Puzzle, slot: number): Point {
  const { slots, ends } = puzzle.plan[slot];
  const heights = [
    ...slots.map((next) => getSlotPlace(puzzle, next).y),
    ...ends.map((end) => getEndPlace(puzzle, end).y),
  ];

  return {
    x: FIRST_SLOT_X + getDepth(puzzle, slot) * SLOT_STEP,
    y: Math.round(heights.reduce((sum, y) => sum + y, 0) / heights.length),
  };
}

export function getHopPlaces(puzzle: Puzzle, { from, to }: Hop): [start: Point, end: Point] {
  return [
    from < 0 ? LEVER : getSlotPlace(puzzle, from),
    'slot' in to ? getSlotPlace(puzzle, to.slot) : getEndPlace(puzzle, to.end),
  ];
}

/** When a spark leaves, in seconds since the lever was pulled. */
export function getHopStart({ step, waits }: Hop): number {
  return step * HOP_SECONDS + waits * WAIT_SECONDS;
}

function getPullSeconds(hops: Hop[]): number {
  return Math.max(...hops.map(getHopStart)) + HOP_SECONDS + PAUSE_SECONDS;
}

export function pointAt(machine: Machine, { x, y }: Point): void {
  const { left, top, width, height } = PICTURE;
  machine.pointer = {
    x: Math.max(left, Math.min(left + width - 1, x)),
    y: Math.max(top, Math.min(top + height - 1, y)),
  };
}

function isNear(point: Point, place: Point, reach: number): boolean {
  return Math.abs(point.x - place.x) <= reach && Math.abs(point.y - place.y) <= reach;
}

/** The missing part that the player points at. */
export function findPointedSlot({ puzzle, pointer, test }: Machine): number | null {
  return test ? null : (puzzle.missing.find((slot) => isNear(pointer, getSlotPlace(puzzle, slot), SLOT_REACH)) ?? null);
}

export function isComplete({ parts }: Machine): boolean {
  return parts.every((part) => part !== null);
}

export function isLeverPointedAt(machine: Machine): boolean {
  return !machine.test && isComplete(machine) && isNear(machine.pointer, LEVER, LEVER_REACH);
}

/** The parts that can go in a place. With help, there are only two: the right one, and one that isn't. */
function listOptions({ solution }: Puzzle, slot: number, hasHelp: boolean): Part[] {
  const right = PARTS.indexOf(solution[slot]);

  return hasHelp ? PARTS.filter((_part, i) => i === right || i === (right + 1) % PARTS.length) : [...PARTS];
}

/** Starts, puts the next part in the place that the player points at, or pulls the lever. */
export function press(machine: Machine, hasHelp: boolean): 'part' | 'pull' | null {
  if (!machine.isStarted) {
    machine.isStarted = true;

    return null;
  }

  const slot = findPointedSlot(machine);
  const { puzzle, parts } = machine;

  if (slot !== null) {
    const options = listOptions(puzzle, slot, hasHelp);
    const index = parts[slot] ? options.indexOf(parts[slot]) : -1;
    parts[slot] = options[(index + 1) % options.length];

    return 'part';
  }

  if (!isLeverPointedAt(machine)) {
    return null;
  }

  const placed = parts as Part[];
  machine.test = {
    pulls: run(puzzle.plan, placed),
    card: createCard(puzzle.plan, placed),
    pull: 0,
    seconds: 0,
    result: null,
    resultSeconds: 0,
  };

  return 'pull';
}

/** Whether everything that happened up to and including this pull is on the card. */
function isRightSoFar({ card }: Machine, test: Test): boolean {
  return card.every((row, end) => row[test.pull] === test.card[end][test.pull]);
}

/** Moves a test forward in time, and goes on to another machine once this one works. */
export function updateMachine(machine: Machine, level: Level, seconds: number): MachineEvent[] {
  const { test } = machine;

  if (!test) {
    return [];
  }

  if (test.result) {
    test.resultSeconds += seconds;

    if (test.resultSeconds < (test.result === 'solved' ? DONE_SECONDS : WRONG_SECONDS)) {
      return [];
    }

    if (test.result === 'solved') {
      Object.assign(machine, { ...createMachine(level), isStarted: true, pointer: machine.pointer });

      return ['next'];
    }

    machine.test = null;

    return [];
  }

  const hops = test.pulls[test.pull];
  const before = test.seconds;
  test.seconds += seconds;
  const arrivals = hops.filter((hop) => 'end' in hop.to).map((hop) => getHopStart(hop) + HOP_SECONDS);
  const events: MachineEvent[] = arrivals.filter((at) => at > before && at <= test.seconds).map(() => 'ring');

  if (test.seconds < getPullSeconds(hops)) {
    return events;
  }

  if (!isRightSoFar(machine, test)) {
    test.result = 'missed';

    return [...events, 'missed'];
  }

  if (test.pull === test.pulls.length - 1) {
    test.result = 'solved';

    return [...events, 'solved'];
  }

  test.pull++;
  test.seconds = 0;

  return [...events, 'pull'];
}
