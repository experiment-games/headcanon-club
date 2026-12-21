import { randomBelow } from '../../random';
import { type EaseRange, pickByEase } from '../level';

// A crate hangs from a crane that goes from side to side. The player lets go of it above the others, and a crate that is too
// far to a side falls off. Positions are in low-resolution pixels: x from the middle, and y up from the ground.

export const CRATE = { width: 30, height: 18 };

/** How many crates there are in a stack. */
export const CRATES_PER_STACK = 6;

/** How far the crane goes to each side. */
export const REACH = 66;

/** How high a crate hangs above the top of the stack. */
export const HANGING_HEIGHT = 62;

/** In pixels per second. */
const SPEED: EaseRange = { veryHard: 190, hard: 152, medium: 108, easy: 66 };

/** How far a crate can be to a side of the one below it. */
const LARGEST_MISS: EaseRange = { veryHard: 5, hard: 7, medium: 10, easy: 13 };

const GRAVITY = 620;

/** How long a crate takes to fall off, and how long a stack stays there once it is done. */
const TUMBLE_SECONDS = 0.8;
const DONE_SECONDS = 1.9;

const CRATE_KINDS = 4;

export type StackEvent = 'landed' | 'missed' | 'finished';

export interface Crate {
  x: number;
  /** Which of the pictures it has. */
  kind: number;
}

export interface Stack {
  isStarted: boolean;
  crates: Crate[];
  /** The crate that hangs from the crane, or that falls. */
  next: Crate;
  /** The way the crane goes. */
  direction: 1 | -1;
  /** How far the crate is above where it lands, and how fast it falls. Null while it hangs. */
  fall: { height: number; speed: number } | null;
  /** A crate that fell off the stack. */
  tumble: { crate: Crate; side: number; seconds: number } | null;
  doneSeconds: number | null;
  /** How long ago the last crate landed. */
  landedSeconds: number;
}

function createCrate(x: number): Crate {
  return { x, kind: randomBelow(CRATE_KINDS) };
}

export function createStack(): Stack {
  return {
    isStarted: false,
    crates: [],
    next: createCrate(-REACH),
    direction: 1,
    fall: null,
    tumble: null,
    doneSeconds: null,
    landedSeconds: Infinity,
  };
}

/** How far to a side a crate can land. The first one only has to land on the pallet in the middle. */
export function getLargestMiss(ease: number): number {
  return pickByEase(LARGEST_MISS, ease);
}

/** Where the next crate has to land. */
export function getTargetX({ crates }: Stack): number {
  return crates.at(-1)?.x ?? 0;
}

/** Starts, or lets go of the crate. Returns whether it did. */
export function press(stack: Stack): boolean {
  if (!stack.isStarted) {
    stack.isStarted = true;

    return false;
  }

  if (stack.fall || stack.tumble || stack.doneSeconds !== null) {
    return false;
  }

  stack.fall = { height: HANGING_HEIGHT, speed: 0 };

  return true;
}

function swing(stack: Stack, ease: number, seconds: number): void {
  const { next } = stack;
  next.x += stack.direction * pickByEase(SPEED, ease) * seconds;

  if (Math.abs(next.x) > REACH) {
    next.x = Math.sign(next.x) * (2 * REACH - Math.abs(next.x));
    stack.direction = stack.direction === 1 ? -1 : 1;
  }
}

/** Hangs another crate on the crane, at the side where it is. */
function hangCrate(stack: Stack): void {
  stack.next = createCrate(stack.next.x < 0 ? -REACH : REACH);
  stack.direction = stack.next.x < 0 ? 1 : -1;
  stack.fall = null;
}

function land(stack: Stack, ease: number): StackEvent {
  const { next, crates } = stack;
  const miss = next.x - getTargetX(stack);

  if (Math.abs(miss) > getLargestMiss(ease)) {
    stack.tumble = { crate: next, side: Math.sign(miss), seconds: 0 };
    hangCrate(stack);

    return 'missed';
  }

  crates.push({ ...next, x: Math.round(next.x) });
  stack.landedSeconds = 0;
  hangCrate(stack);

  if (crates.length < CRATES_PER_STACK) {
    return 'landed';
  }

  stack.doneSeconds = 0;

  return 'finished';
}

/** Moves everything forward in time. */
export function updateStack(stack: Stack, ease: number, seconds: number): StackEvent | null {
  stack.landedSeconds += seconds;

  if (!stack.isStarted) {
    return null;
  }

  if (stack.doneSeconds !== null) {
    stack.doneSeconds += seconds;

    if (stack.doneSeconds > DONE_SECONDS) {
      Object.assign(stack, createStack(), { isStarted: true });
    }

    return null;
  }

  if (stack.tumble) {
    stack.tumble.seconds += seconds;

    if (stack.tumble.seconds > TUMBLE_SECONDS) {
      stack.tumble = null;
    }
  }

  const { fall } = stack;

  if (!fall) {
    swing(stack, ease, seconds);

    return null;
  }

  fall.speed += GRAVITY * seconds;
  fall.height -= fall.speed * seconds;

  return fall.height <= 0 ? land(stack, ease) : null;
}
