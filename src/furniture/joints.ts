import type { Point } from '../types';

// A piece on a corner of a wall that joins the wall on its sides. Its state says on which sides the wall goes on.

/** What the state of a piece on a corner has for each side on which the wall goes on from it. */
export const JOINT_ARMS: { step: Point; state: number }[] = [
  { step: { x: 1, y: 0 }, state: 1 },
  { step: { x: 0, y: 1 }, state: 2 },
  { step: { x: -1, y: 0 }, state: 4 },
  { step: { x: 0, y: -1 }, state: 8 },
];

/** How many states a piece on a corner has for one look. The states of its next look follow those. */
export const JOINT_STATES = 16;
