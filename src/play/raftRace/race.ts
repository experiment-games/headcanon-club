import { type EaseRange, pickByEase } from '../level';

// The rules of a race on rafts. Everything is in low-resolution pixels: across the water with 0 in the middle, and along
// it from the start. All rafts are equally fast, so only steering decides who wins.

/** How large something is that floats, from its middle to its sides. */
interface Size {
  across: number;
  along: number;
}

/** How far a raft can go from the middle, and how large it looks. */
export const REACH = 78;
export const RAFT_SIZE: Size = { across: 16, along: 8 };

export const COURSE_LENGTH = 1750;
const FIRST_ROW = 190;
const LAST_ROW_BEFORE_FINISH = 80;

/** How large everything in the way looks. */
export const OBSTACLE_SIZES = {
  rocks: { across: 17, along: 9 },
  barrel: { across: 9, along: 5 },
};

/** How far a raft goes over the edge of something before they bump, so that a near miss is never a hit. */
export const BUMP_OVERLAP: Size = { across: 4, along: 3 };

/**
 * How far it is from one row of rocks to the next, and how wide the way through is. Very hard has the course of hard,
 * because a narrower one makes the others bump more often than the player.
 */
const ROW_DISTANCE: EaseRange = { veryHard: 92, hard: 92, medium: 106, easy: 126 };
const GAP_WIDTH: EaseRange = { veryHard: 40, hard: 40, medium: 48, easy: 62 };

/** How far the way through a row can be from the one before it. */
const GAP_STEP: EaseRange = { veryHard: 62, hard: 62, medium: 60, easy: 56 };
const SHORTEST_GAP_STEP = 24;

/** In pixels per second. */
const SPEED = 72;
/** How much faster than the player the others go outside of a current. */
const RIVAL_SPEEDING: EaseRange = { veryHard: 1.08, hard: 1, easy: 1 };
const CURRENT_SPEED = 128;
const SPEEDING_UP = 95;
const SLOWING_DOWN = 30;
const STEERING_SPEED = 140;

/** How quickly a raft goes to where it is steered: the share of the way per second. */
const STEERING = 9;

/** How far behind the middle of a row a raft is free to go to the next one. */
export const CLEAR_DISTANCE = 27;

/** How long a raft stands still after a bump, and how fast it then slides past what it bumped into. */
const BUMP_SECONDS = 0.55;
const SLIDE_SPEED = 80;

/** How large a current is, and the chance of one between two rows. */
export const CURRENT_SIZE = { across: 13, along: 27 };
const CURRENT_CHANCE = 0.75;

/** Where a current is between two rows, and how far it can be from the next way through, so that both can be reached. */
const CURRENT_PLACE = 0.45;
const CURRENT_DETOUR = 38;

/** How often a rival misjudges a row, and how often it goes for a current. */
const MISS_CHANCE: EaseRange = { veryHard: 0, hard: 0.02, medium: 0.1, easy: 0.34 };
const CURRENT_WISH: EaseRange = { veryHard: 1, hard: 0.8, medium: 0.4, easy: 0.1 };

/** How far apart the rafts start, and how hard the others keep away from the player and each other. */
const START_DISTANCE = 44;
const MAKING_WAY_SPEED = 70;
const FOLLOWING_SPEED = 52;

/** How long every count before the start takes, and how many there are. */
const COUNT_SECONDS = 0.7;
export const COUNTS = 3;

/** How long the places are shown before the next race. */
const RESULT_SECONDS = 3.4;

export interface Obstacle {
  kind: keyof typeof OBSTACLE_SIZES;
  x: number;
  distance: number;
  /** The side where the way through is. A raft that bumps into it slides off there. */
  freeSide: -1 | 1;
}

export interface Row {
  distance: number;
  /** The middle of the way through. */
  gap: number;
  obstacles: Obstacle[];
}

export interface Current {
  x: number;
  distance: number;
}

/** What a rival does at a row: where it goes through, or thinks that it can, and which current it takes on the way. */
interface Plan {
  x: number;
  current: Current | null;
}

export interface Raft {
  x: number;
  distance: number;
  /** Where it is steered to. */
  target: number;
  speed: number;
  /** Sideways, for which way it turns. */
  drift: number;
  bumpedInto: Obstacle | null;
  /** What it slid off, and can't steer back into until it is past it. */
  passing: Obstacle | null;
  bumpSeconds: number;
  isInCurrent: boolean;
  /** How fast it goes outside of a current. */
  cruisingSpeed: number;
  /** For every row. The player makes their own plans. */
  plans: Plan[];
}

export interface Race {
  phase: 'waiting' | 'countdown' | 'racing' | 'finished';
  /** Since the phase started. */
  seconds: number;
  /** The player is the first one. */
  rafts: Raft[];
  rows: Row[];
  currents: Current[];
  /** In the order of their places. */
  finishers: Raft[];
}

export type RaceEvent = 'count' | 'go' | 'bumped' | 'current' | 'won' | 'lost';

function clamp(value: number, limit: number): number {
  return Math.max(-limit, Math.min(limit, value));
}

/** Goes a step towards a number, and no further than that. */
function approach(value: number, goal: number, step: number): number {
  return value + clamp(goal - value, step);
}

/** Fills the water between the way through and one side. What is left there is too narrow, or only for the daring. */
function createObstacles(gapEdge: number, side: -1 | 1, distance: number): Obstacle[] {
  const obstacles: Obstacle[] = [];
  let edge = gapEdge * side;

  while (edge < REACH + RAFT_SIZE.across) {
    const space = REACH + RAFT_SIZE.across - edge;
    const kind = space > OBSTACLE_SIZES.rocks.across * 1.6 ? 'rocks' : 'barrel';
    const { across } = OBSTACLE_SIZES[kind];
    obstacles.push({
      kind,
      x: side * (edge + across),
      distance: distance + (Math.random() - 0.5) * 10,
      freeSide: side === 1 ? -1 : 1,
    });
    edge += across * 2 + 8;
  }

  return obstacles;
}

/** Picks a way through that is never right behind the last one, and never too far away from it. */
function pickGap(previous: number, ease: number): number {
  const limit = REACH + RAFT_SIZE.across - pickByEase(GAP_WIDTH, ease) / 2;
  const longest = pickByEase(GAP_STEP, ease);
  const step = SHORTEST_GAP_STEP + Math.random() * (longest - SHORTEST_GAP_STEP);
  const side = Math.random() < 0.5 ? -1 : 1;
  const isOutside = Math.abs(previous + side * step) > limit;

  return clamp(previous + (isOutside ? -side : side) * step, limit);
}

function createRows(ease: number): Row[] {
  const halfGap = pickByEase(GAP_WIDTH, ease) / 2;
  const rows: Row[] = [];
  let gap = 0;

  for (
    let distance = FIRST_ROW;
    distance <= COURSE_LENGTH - LAST_ROW_BEFORE_FINISH;
    distance += pickByEase(ROW_DISTANCE, ease)
  ) {
    gap = pickGap(gap, ease);
    const obstacles = [...createObstacles(gap - halfGap, -1, distance), ...createObstacles(gap + halfGap, 1, distance)];
    rows.push({ distance, gap, obstacles });
  }

  return rows;
}

/** Puts currents between rows, where they are often a detour. */
function createCurrents(rows: Row[]): Current[] {
  return rows.slice(1).flatMap((row, i) => {
    const previous = rows[i];

    return Math.random() < CURRENT_CHANCE
      ? [
          {
            x: clamp(row.gap + (Math.random() * 2 - 1) * CURRENT_DETOUR, REACH - 8),
            distance: previous.distance + (row.distance - previous.distance) * CURRENT_PLACE,
          },
        ]
      : [];
  });
}

function createPlans(rows: Row[], currents: Current[], ease: number): Plan[] {
  const halfGap = pickByEase(GAP_WIDTH, ease) / 2;
  const missChance = pickByEase(MISS_CHANCE, ease);
  const currentWish = pickByEase(CURRENT_WISH, ease);

  return rows.map(({ distance, gap }, i): Plan => {
    const side = Math.random() < 0.5 ? -1 : 1;
    const isMiss = Math.random() < missChance;
    const previousDistance = rows[i - 1]?.distance ?? 0;
    const current = currents.find(
      (candidate) => candidate.distance > previousDistance && candidate.distance < distance,
    );

    return {
      x: gap + side * (isMiss ? halfGap + 4 : Math.random() * (halfGap - RAFT_SIZE.across) * 0.45),
      current: current && Math.random() < currentWish ? current : null,
    };
  });
}

function createRaft(x: number, plans: Plan[], cruisingSpeed = SPEED): Raft {
  return {
    x,
    distance: 0,
    target: x,
    speed: 0,
    drift: 0,
    bumpedInto: null,
    passing: null,
    bumpSeconds: 0,
    isInCurrent: false,
    cruisingSpeed,
    plans,
  };
}

export function createRace(ease: number): Race {
  const rows = createRows(ease);
  const currents = createCurrents(rows);
  const rivalSpeed = SPEED * pickByEase(RIVAL_SPEEDING, ease);
  const rivals = [-1, 1].map((side) =>
    createRaft(side * START_DISTANCE, createPlans(rows, currents, ease), rivalSpeed),
  );

  return { phase: 'waiting', seconds: 0, rafts: [createRaft(0, []), ...rivals], rows, currents, finishers: [] };
}

function startPhase(race: Race, phase: Race['phase']): void {
  race.phase = phase;
  race.seconds = 0;
}

/** Starts the countdown, once the player is ready. */
export function startRace(race: Race): void {
  if (race.phase === 'waiting') {
    startPhase(race, 'countdown');
  }
}

/** Whether it is time for the next race. */
export function isOver({ phase, seconds }: Race): boolean {
  return phase === 'finished' && seconds > RESULT_SECONDS;
}

/** How many of the lights before the start are on. */
export function getCount({ phase, seconds }: Race): number {
  return phase === 'countdown' ? Math.min(COUNTS, Math.floor(seconds / COUNT_SECONDS) + 1) : 0;
}

export function steerTo({ rafts: [player] }: Race, x: number): void {
  player.target = clamp(x, REACH);
}

/** How much a raft is over something that is round from above: 1 in its middle, and 0 or less outside of it. */
function getOverlap(raft: Raft, { x, distance }: { x: number; distance: number }, size: Size): number {
  const across = size.across + RAFT_SIZE.across;
  const along = size.along + RAFT_SIZE.along;

  return 1 - Math.hypot((raft.x - x) / across, (raft.distance - distance) / along);
}

function isBumping(raft: Raft, place: { x: number; distance: number }, { across, along }: Size): boolean {
  return getOverlap(raft, place, { across: across - BUMP_OVERLAP.across, along: along - BUMP_OVERLAP.along }) > 0;
}

/** What a raft is stuck against right now. It can only be in the nearest rows. */
function findBump({ rows }: Race, raft: Raft): Obstacle | null {
  for (const { distance, obstacles } of rows) {
    if (Math.abs(distance - raft.distance) < 40) {
      const obstacle = obstacles.find((candidate) => isBumping(raft, candidate, OBSTACLE_SIZES[candidate.kind]));

      if (obstacle) {
        return obstacle;
      }
    }
  }

  return null;
}

/** How far to the side of something a raft has to be to get past it. */
function getPassingDistance({ kind }: Obstacle): number {
  return OBSTACLE_SIZES[kind].across + RAFT_SIZE.across - BUMP_OVERLAP.across;
}

/** Lets a raft that bumped into something stand still for a moment, and then slide past it on the free side. */
function recover(race: Race, raft: Raft, obstacle: Obstacle, seconds: number): void {
  raft.bumpSeconds -= seconds;

  if (raft.bumpSeconds > 0) {
    return;
  }

  raft.x += obstacle.freeSide * SLIDE_SPEED * seconds;
  raft.target = raft.x;

  // There can be something else between this and the way through.
  raft.bumpedInto = findBump(race, raft);

  if (!raft.bumpedInto && Math.abs(raft.x - obstacle.x) < getPassingDistance(obstacle)) {
    raft.bumpedInto = obstacle;
  } else if (!raft.bumpedInto) {
    raft.passing = obstacle;
  }
}

/** Keeps a raft from going back into what it just slid off. */
function keepPassing(raft: Raft): void {
  const { passing } = raft;

  if (!passing) {
    return;
  }

  if (raft.distance > passing.distance + CLEAR_DISTANCE) {
    raft.passing = null;

    return;
  }

  const edge = passing.x + passing.freeSide * getPassingDistance(passing);
  raft.x = passing.freeSide === 1 ? Math.max(raft.x, edge) : Math.min(raft.x, edge);
}

function steer(raft: Raft, seconds: number): void {
  const distance = raft.target - raft.x;
  const step = clamp(distance * Math.min(1, STEERING * seconds), STEERING_SPEED * seconds);
  raft.x += step;
  raft.drift = seconds ? step / seconds : 0;
}

/** Steers a rival to the next row, or first to a current before it. */
function followPlan({ rows }: Race, raft: Raft): void {
  const index = rows.findIndex(({ distance }) => distance > raft.distance - CLEAR_DISTANCE);
  const plan = raft.plans[index];

  if (plan) {
    const { x, current } = plan;
    raft.target = clamp(current && current.distance > raft.distance ? current.x : x, REACH);
  }
}

/**
 * Keeps a rival off the other rafts. It makes way for the player, so that nobody pushes them into a rock, and falls in
 * behind another rival.
 */
function makeWay({ rafts: [player, ...rivals] }: Race, raft: Raft, seconds: number): void {
  if (isBumping(raft, player, RAFT_SIZE)) {
    const side = raft.x === player.x ? (raft === rivals[0] ? -1 : 1) : Math.sign(raft.x - player.x);
    const steeringBack = Math.min(0, raft.drift * side);
    raft.x = clamp(raft.x + side * (MAKING_WAY_SPEED - steeringBack) * seconds, REACH);
  }

  const isBehind = rivals.some((rival) => rival.distance > raft.distance && isBumping(raft, rival, RAFT_SIZE));

  if (isBehind) {
    raft.speed = Math.min(raft.speed, FOLLOWING_SPEED);
  }
}

/** Moves a raft along. Returns what happened to it. */
function moveRaft(race: Race, raft: Raft, seconds: number): 'bumped' | 'current' | null {
  if (raft.bumpedInto) {
    recover(race, raft, raft.bumpedInto, seconds);

    return null;
  }

  steer(raft, seconds);
  keepPassing(raft);
  const wasInCurrent = raft.isInCurrent;
  raft.isInCurrent = race.currents.some((current) => getOverlap(raft, current, CURRENT_SIZE) > 0.2);
  const goalSpeed = raft.isInCurrent ? CURRENT_SPEED : raft.cruisingSpeed;
  const change = goalSpeed > raft.speed ? SPEEDING_UP * (raft.isInCurrent ? 3 : 1) : SLOWING_DOWN;
  raft.speed = approach(raft.speed, goalSpeed, change * seconds);
  raft.distance += raft.speed * seconds;
  const obstacle = findBump(race, raft);

  if (obstacle) {
    Object.assign(raft, { bumpedInto: obstacle, bumpSeconds: BUMP_SECONDS, speed: 0, drift: 0 });

    return 'bumped';
  }

  return raft.isInCurrent && !wasInCurrent ? 'current' : null;
}

/** Lets a raft glide on behind the finish. */
function glide(raft: Raft, seconds: number): void {
  raft.speed = approach(raft.speed, 0, SPEED * 0.8 * seconds);
  raft.distance += raft.speed * seconds;
  raft.drift = 0;
}

/** Moves everything forward in time, and returns what happened. */
export function updateRace(race: Race, seconds: number): RaceEvent[] {
  const [player, ...rivals] = race.rafts;
  const previousCount = getCount(race);
  const events: RaceEvent[] = [];
  race.seconds += seconds;

  if (race.phase === 'countdown') {
    if (race.seconds >= COUNT_SECONDS * COUNTS) {
      startPhase(race, 'racing');
      events.push('go');
    } else if (getCount(race) !== previousCount || race.seconds === seconds) {
      events.push('count');
    }
  }

  if (race.phase === 'waiting' || race.phase === 'countdown') {
    return events;
  }

  for (const raft of race.rafts) {
    if (race.finishers.includes(raft)) {
      glide(raft, seconds);

      continue;
    }

    if (raft !== player) {
      followPlan(race, raft);
    }

    const event = moveRaft(race, raft, seconds);

    if (event && raft === player) {
      events.push(event);
    }

    if (raft.distance >= COURSE_LENGTH) {
      race.finishers.push(raft);
    }
  }

  rivals.filter((rival) => !rival.bumpedInto).forEach((rival) => makeWay(race, rival, seconds));

  if (race.phase === 'racing' && race.finishers.includes(player)) {
    startPhase(race, 'finished');
    events.push(race.finishers[0] === player ? 'won' : 'lost');
  }

  return events;
}
