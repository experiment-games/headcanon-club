import { pickRandom, randomBelow } from '../../random';
import type { Level } from '../level';

// A machine with missing parts, which the game makes up. Its parts do what they also do with the wires in a room, so this
// teaches how to build one. A card shows what has to happen every time that the lever is pulled, and only one choice of
// parts does exactly that.

/** A joint sends sparks on in every direction. */
export const PARTS = ['joint', 'railwaySwitch', 'countingCog', 'hourglass'] as const;

export type Part = (typeof PARTS)[number];

/** How often the lever is pulled, and how many sparks a counting cog needs. */
export const PULL_COUNT = 6;
const COG_COUNT = 3;

/** A place for a part, with what its wires go to: other places, or the things at the end. */
export interface Slot {
  /** Indexes of places. */
  slots: number[];
  /** Indexes of things at the end. */
  ends: number[];
}

/** How the places are connected. The wire of the lever goes to the first one. */
export type Plan = Slot[];

const SMALL_PLAN: Plan = [{ slots: [], ends: [0, 1] }];
const MEDIUM_PLAN: Plan = [
  { slots: [1], ends: [0] },
  { slots: [], ends: [1, 2] },
];
const LARGE_PLAN: Plan = [
  { slots: [1, 2], ends: [] },
  { slots: [], ends: [0, 1] },
  { slots: [], ends: [2] },
];
const WIDE_PLAN: Plan = [
  { slots: [1, 2, 3], ends: [] },
  { slots: [], ends: [0] },
  { slots: [], ends: [1] },
  { slots: [], ends: [2] },
];

/** A spark that goes from one place to another, or to an end. The lever is place -1. */
export interface Hop {
  from: number;
  to: { slot: number } | { end: number };
  /** How many wires it passed before this one, and in how many hourglasses it waited. */
  step: number;
  waits: number;
}

export interface Puzzle {
  plan: Plan;
  /** What is in every place. */
  solution: Part[];
  /** The places where the part is missing. */
  missing: number[];
}

const LEVELS: Record<Level, { plans: Plan[]; missingCount: number }> = {
  easy: { plans: [SMALL_PLAN, MEDIUM_PLAN], missingCount: 1 },
  medium: { plans: [MEDIUM_PLAN], missingCount: 2 },
  hard: { plans: [LARGE_PLAN], missingCount: 3 },
  veryHard: { plans: [WIDE_PLAN], missingCount: 4 },
};

export function countEnds(plan: Plan): number {
  return Math.max(...plan.flatMap(({ ends }) => ends)) + 1;
}

/** Pulls the lever a few times, and returns everywhere that a spark goes, for each time. */
export function run(plan: Plan, parts: Part[]): Hop[][] {
  const counts = plan.map(() => 0);

  function enter(slot: number, step: number, waits: number): Hop[] {
    const part = parts[slot];
    const { slots, ends } = plan[slot];
    const targets: Hop['to'][] = [...slots.map((next) => ({ slot: next })), ...ends.map((end) => ({ end }))];
    const count = counts[slot]++;

    if (part === 'countingCog' && (count + 1) % COG_COUNT) {
      return [];
    }

    const chosen = part === 'railwaySwitch' ? targets.filter((_target, i) => i % 2 === count % 2) : targets;
    const newWaits = waits + (part === 'hourglass' ? 1 : 0);

    return chosen.flatMap((to) => [
      { from: slot, to, step, waits: newWaits },
      ...('slot' in to ? enter(to.slot, step + 1, newWaits) : []),
    ]);
  }

  return Array.from({ length: PULL_COUNT }, () => [
    { from: -1, to: { slot: 0 }, step: 0, waits: 0 },
    ...enter(0, 1, 0),
  ]);
}

/** In how many hourglasses a spark waited before it reached an end, for every pull. Null if none got there. */
export type Card = (number | null)[][];

/** What happens at every end, as [end][pull]. */
export function createCard(plan: Plan, parts: Part[]): Card {
  const pulls = run(plan, parts);

  return Array.from({ length: countEnds(plan) }, (_end, end) =>
    pulls.map((hops) => hops.find(({ to }) => 'end' in to && to.end === end)?.waits ?? null),
  );
}

/** Every way to put a part in all missing places. */
function listChoices({ solution, missing }: Puzzle): Part[][] {
  return missing.reduce<Part[][]>(
    (choices, slot) => choices.flatMap((parts) => PARTS.map((part) => parts.with(slot, part))),
    [solution],
  );
}

/** Whether something happens at every end, and only the solution does what is on the card. */
export function isFair(puzzle: Puzzle): boolean {
  const { plan, solution } = puzzle;
  const card = createCard(plan, solution);
  const key = JSON.stringify(card);
  const matches = listChoices(puzzle).filter((parts) => JSON.stringify(createCard(plan, parts)) === key);

  return matches.length === 1 && card.every((row) => row.some((waits) => waits !== null));
}

export function createPuzzle(level: Level): Puzzle {
  const { plans, missingCount } = LEVELS[level];

  for (;;) {
    const plan = pickRandom(plans);
    const solution = plan.map(() => pickRandom(PARTS));
    const missing = plan.map((_slot, i) => i);

    while (missing.length > missingCount) {
      missing.splice(randomBelow(missing.length), 1);
    }

    const puzzle = { plan, solution, missing };

    if (isFair(puzzle)) {
      return puzzle;
    }
  }
}
