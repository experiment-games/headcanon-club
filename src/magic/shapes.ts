import type { Vector } from '../types';

// Recognises what a player draws with the wand. It has to work for a small child with one finger on a moving bus, so it
// only looks at which way the line goes on and which way it swings, and not at how neat it is.

/** A wave goes on sideways while it swings up and down. A bolt goes on downwards or upwards while it swings sideways. */
export type MagicShape = 'wave' | 'bolt';

/** The longest side of the smallest drawing that counts, in low-resolution pixels. */
const MINIMUM_SIZE = 14;

/** How far a line has to swing, compared to how far it goes on. Less than this is a straight line from a shaky hand. */
const MINIMUM_SWING = 0.1;

/** How often a line has to change direction. An arch or a corner does that once. */
const MINIMUM_TURNS = 2;

/** How far back a line has to go before that is a turn, as a part of its size in that direction. */
const SWING_TOLERANCE = 0.25;
const COURSE_TOLERANCE = 0.2;

function getExtent(values: number[]): number {
  return Math.max(...values) - Math.min(...values);
}

/** How often the values change between going up and going down, without counting anything smaller than the tolerance. */
function countTurns(values: number[], tolerance: number): number {
  let turns = 0;
  let direction = 0;
  let lowest = values[0];
  let highest = values[0];

  for (const value of values) {
    lowest = Math.min(lowest, value);
    highest = Math.max(highest, value);

    if (direction <= 0 && value - lowest > tolerance) {
      turns += direction < 0 ? 1 : 0;
      direction = 1;
      highest = value;
    } else if (direction >= 0 && highest - value > tolerance) {
      turns += direction > 0 ? 1 : 0;
      direction = -1;
      lowest = value;
    }
  }

  return turns;
}

/** Whether a line keeps going one way along its course, and goes back and forth across it. */
function isSwinging(course: number[], swing: number[]): boolean {
  const courseExtent = getExtent(course);
  const swingExtent = getExtent(swing);

  return (
    swingExtent >= courseExtent * MINIMUM_SWING &&
    countTurns(course, courseExtent * COURSE_TOLERANCE) === 0 &&
    countTurns(swing, swingExtent * SWING_TOLERANCE) >= MINIMUM_TURNS
  );
}

/** Finds the shape of a drawn line, or null if it is something else. */
export function recogniseShape(points: Vector[]): MagicShape | null {
  if (points.length < 2) {
    return null;
  }

  const across = points.map(([x]) => x);
  const down = points.map(([, y]) => y);

  if (Math.max(getExtent(across), getExtent(down)) < MINIMUM_SIZE) {
    return null;
  }

  if (isSwinging(across, down)) {
    return 'wave';
  }

  return isSwinging(down, across) ? 'bolt' : null;
}
