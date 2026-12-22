import { type EaseRange, pickByEase } from '../level';

// The rules of skating over the roofs. The skater goes to the right by themselves, and the player only jumps: once from
// the ground, and once more in the air to turn all the way around. Everything is in pixels, and heights go up.

/** How many tricks in a row are a task. Falling or landing halfway a turn starts the row again. */
export const TRICKS_PER_LINE = 6;

const JUMP_SPEED = 232;
const GRAVITY = 640;

/** How long someone is in the air after a jump from one roof to another one that is as high. */
export const JUMP_SECONDS = (2 * JUMP_SPEED) / GRAVITY;

/** In pixels per second. */
const SPEED: EaseRange = { veryHard: 200, hard: 172, medium: 132, easy: 96 };

/** How long it takes to turn all the way around. */
const SPIN_SECONDS: EaseRange = { veryHard: 0.55, hard: 0.5, medium: 0.44, easy: 0.34 };

/** How wide the space between two roofs is, as a part of the longest jump. */
const GAP_SHARE: EaseRange = { veryHard: 0.74, hard: 0.66, medium: 0.52, easy: 0.34 };

/** How much higher or lower the next roof can be. */
const HEIGHT_STEP: EaseRange = { veryHard: 17, hard: 15, medium: 12, easy: 7 };
const LOWEST_ROOF = -16;
const HIGHEST_ROOF = 16;

/** How long it takes to get across a roof, in seconds. Those with something on them are longer. */
const EMPTY_ROOF_SECONDS = [0.9, 1.6];
const RAIL_SECONDS = [0.75, 1.25];
const BOX_PLACE_SECONDS = [1.05, 1.35];
const APPROACH_SECONDS = 0.8;
const RUN_OUT_SECONDS = 0.85;

export const RAIL_HEIGHT = 15;
export const BOX = { width: 15, height: 13 };

/** How far the skater can be past an edge and still jump, in seconds. A finger is often a bit late. */
const LATE_JUMP_SECONDS = 0.07;

/** How far below the roof someone falls before they are back. */
const FALL_DEPTH = 120;
const DROP_HEIGHT = 46;

/** How long there are sparks after a trick. */
export const CHEER_SECONDS = 0.5;

/** How far ahead there are roofs, and how far behind they are forgotten. */
const VIEW_AHEAD = 700;
const VIEW_BEHIND = 500;

export interface Roof {
  start: number;
  end: number;
  height: number;
  /** What it looks like. */
  seed: number;
  rail: { start: number; end: number } | null;
  /** Where a box starts that has to be jumped over. */
  box: number | null;
}

export interface Run {
  /** The skater stands still until the player is ready. */
  isStarted: boolean;
  seconds: number;
  x: number;
  y: number;
  /** Upwards. */
  speedY: number;
  state: 'ground' | 'rail' | 'air' | 'falling';
  /** How far a turn in the air is, from 0 to 1. Null for someone who doesn't turn. */
  spin: number | null;
  /** How many whole turns there were since the last jump. */
  turnCount: number;
  /** Since the skater left the ground. */
  airSeconds: number;
  hasJumped: boolean;
  /** How long the skater still wobbles, after a bad landing. */
  wobbleSeconds: number;
  /** Tricks in a row. */
  trickCount: number;
  /** How long there are still sparks around the skater, after a trick. */
  cheerSeconds: number;
  roofs: Roof[];
}

export type RunEvent = 'jump' | 'spin' | 'trick' | 'slide' | 'missed' | 'finished';

function pickBetween([from, to]: number[]): number {
  return from + Math.random() * (to - from);
}

export function getSpeed(ease: number): number {
  return pickByEase(SPEED, ease);
}

/** How long a jump to a higher roof lasts until the skater is back at the height of that roof. */
function getJumpSecondsUp(rise: number): number {
  return (JUMP_SPEED + Math.sqrt(JUMP_SPEED ** 2 - 2 * GRAVITY * Math.max(0, rise))) / GRAVITY;
}

function createRoof(previous: Roof, ease: number): Roof {
  const speed = getSpeed(ease);
  const step = pickByEase(HEIGHT_STEP, ease) * (Math.random() * 2 - 1);
  const height = Math.round(Math.max(LOWEST_ROOF, Math.min(HIGHEST_ROOF, previous.height + step)));
  // The longest jump is shorter to a higher roof, so the gap to one is narrower too.
  const longestJump = speed * getJumpSecondsUp(height - previous.height);
  const gap = longestJump * pickByEase(GAP_SHARE, ease) * (0.72 + Math.random() * 0.28);
  const start = previous.end + gap;
  const roof = { start, height, seed: Math.floor(Math.random() * 1000), rail: null, box: null };
  const chance = Math.random();

  if (chance < 0.5) {
    const railStart = start + speed * APPROACH_SECONDS;
    const railEnd = railStart + speed * pickBetween(RAIL_SECONDS);

    return { ...roof, end: railEnd + speed * RUN_OUT_SECONDS, rail: { start: railStart, end: railEnd } };
  }

  if (chance < 0.72) {
    const box = start + speed * pickBetween(BOX_PLACE_SECONDS);

    return { ...roof, end: box + BOX.width + speed * (JUMP_SECONDS / 2 + RUN_OUT_SECONDS), box };
  }

  return { ...roof, end: start + speed * pickBetween(EMPTY_ROOF_SECONDS) };
}

function addRoofs(run: Run, ease: number): void {
  while (run.roofs[run.roofs.length - 1].end < run.x + VIEW_AHEAD) {
    run.roofs.push(createRoof(run.roofs[run.roofs.length - 1], ease));
  }

  run.roofs = run.roofs.filter(({ end }) => end > run.x - VIEW_BEHIND);
}

export function createRun(ease: number): Run {
  const speed = getSpeed(ease);
  const firstRoof: Roof = { start: -600, end: speed * 1.5, height: 0, seed: 7, rail: null, box: null };
  const run: Run = {
    isStarted: false,
    seconds: 0,
    x: 0,
    y: 0,
    speedY: 0,
    state: 'ground',
    spin: null,
    turnCount: 0,
    airSeconds: 0,
    hasJumped: false,
    wobbleSeconds: 0,
    trickCount: 0,
    cheerSeconds: 0,
    roofs: [firstRoof],
  };
  addRoofs(run, ease);

  return run;
}

export function findRoof({ roofs }: Run, x: number): Roof | undefined {
  return roofs.find(({ start, end }) => x >= start && x <= end);
}

/** The next edge that the skater has to jump from, or the next box to jump over. */
export function findNextObstacle({ roofs, x }: Run): number {
  const places = roofs.flatMap(({ end, box }) => (box === null ? [end] : [box, end]));

  return places.find((place) => place >= x) ?? Infinity;
}

function leaveGround(run: Run, speedY: number): void {
  Object.assign(run, { state: 'air', speedY, spin: null, turnCount: 0, airSeconds: 0, hasJumped: speedY > 0 });
}

/** Starts the run, jumps, or turns around in the air. */
export function press(run: Run): RunEvent[] {
  if (!run.isStarted) {
    run.isStarted = true;

    return [];
  }

  const isLateJump = run.state === 'air' && !run.hasJumped && run.airSeconds <= LATE_JUMP_SECONDS;

  if (run.state === 'ground' || run.state === 'rail' || isLateJump) {
    leaveGround(run, JUMP_SPEED);

    return ['jump'];
  }

  if (run.state === 'air' && run.spin === null) {
    run.spin = 0;

    return ['spin'];
  }

  return [];
}

/** Adds to the row of tricks, and starts a new one once it is complete. */
function countTricks(run: Run, count: number, kind: 'trick' | 'slide'): RunEvent[] {
  if (!count) {
    return [];
  }

  run.trickCount += count;
  run.cheerSeconds = CHEER_SECONDS;

  if (run.trickCount < TRICKS_PER_LINE) {
    return [kind];
  }

  run.trickCount = 0;

  return [kind, 'finished'];
}

/** Ends the row, also if there was nothing in it yet. */
function stumble(run: Run): RunEvent[] {
  Object.assign(run, { trickCount: 0, wobbleSeconds: 0.6, spin: null, turnCount: 0 });

  return ['missed'];
}

function land(run: Run, height: number, state: 'ground' | 'rail'): RunEvent[] {
  const isHalfway = run.spin !== null;
  const { turnCount } = run;
  Object.assign(run, { y: height, speedY: 0, state, spin: null, turnCount: 0 });

  if (isHalfway) {
    return stumble(run);
  }

  const events = countTricks(run, turnCount, 'trick');

  return state === 'rail' ? [...events, ...countTricks(run, 1, 'slide')] : events;
}

function getRailAt(run: Run): number | null {
  const roof = findRoof(run, run.x);

  return roof?.rail && run.x >= roof.rail.start && run.x <= roof.rail.end ? roof.height + RAIL_HEIGHT : null;
}

function updateAir(run: Run, ease: number, seconds: number): RunEvent[] {
  const previousY = run.y;
  run.airSeconds += seconds;
  run.speedY -= GRAVITY * seconds;
  run.y += run.speedY * seconds;

  if (run.spin !== null) {
    run.spin += seconds / pickByEase(SPIN_SECONDS, ease);

    if (run.spin >= 1) {
      run.spin = null;
      run.turnCount++;
    }
  }

  const roof = findRoof(run, run.x);
  const rail = getRailAt(run);

  if (run.speedY > 0) {
    return [];
  }

  if (rail !== null && previousY >= rail && run.y <= rail) {
    return land(run, rail, 'rail');
  }

  if (roof && previousY >= roof.height - 4 && run.y <= roof.height) {
    return land(run, roof.height, 'ground');
  }

  const nextRoof = run.roofs.find(({ end }) => end > run.x)!;

  // Someone who is below the roofs can't get back on them, unless they can still jump.
  const canJumpLate = !run.hasJumped && run.airSeconds <= LATE_JUMP_SECONDS;

  if (run.y < nextRoof.height - 6 && !canJumpLate) {
    run.state = 'falling';

    return stumble(run);
  }

  return [];
}

/** Goes down between two roofs, and comes back on the next one. */
function updateFall(run: Run, seconds: number): void {
  const nextRoof = run.roofs.find(({ end }) => end > run.x)!;
  run.speedY -= GRAVITY * seconds;
  run.y += run.speedY * seconds;

  if (run.y < nextRoof.height - FALL_DEPTH) {
    Object.assign(run, { x: nextRoof.start + 12, y: nextRoof.height + DROP_HEIGHT, wobbleSeconds: 0 });
    leaveGround(run, 0);

    // It isn't a jump from an edge, so that the next press is a turn.
    run.hasJumped = true;
  }
}

function updateGround(run: Run): RunEvent[] {
  const roof = findRoof(run, run.x);

  if (run.state === 'rail') {
    if (getRailAt(run) === null) {
      leaveGround(run, 0);
    }

    return [];
  }

  if (!roof) {
    leaveGround(run, 0);

    return [];
  }

  return [];
}

/** Whether the skater goes into a box, which only makes them hop over it. */
function updateBox(run: Run, previousX: number): RunEvent[] {
  const roof = findRoof(run, run.x);

  if (!roof || roof.box === null || run.state === 'falling' || run.y >= roof.height + BOX.height) {
    return [];
  }

  const isHit = previousX < roof.box && run.x >= roof.box;

  if (!isHit) {
    return [];
  }

  leaveGround(run, JUMP_SPEED * 0.8);
  run.y = Math.max(run.y, roof.height + BOX.height * 0.6);

  return stumble(run);
}

/** Moves everything forward in time, and returns what happened. */
export function updateRun(run: Run, ease: number, seconds: number): RunEvent[] {
  if (!run.isStarted) {
    return [];
  }

  run.seconds += seconds;
  run.wobbleSeconds = Math.max(0, run.wobbleSeconds - seconds);
  run.cheerSeconds = Math.max(0, run.cheerSeconds - seconds);

  if (run.state === 'falling') {
    updateFall(run, seconds);

    return [];
  }

  const previousX = run.x;
  run.x += getSpeed(ease) * seconds;
  addRoofs(run, ease);
  const boxEvents = updateBox(run, previousX);

  return [...boxEvents, ...(run.state === 'air' ? updateAir(run, ease, seconds) : updateGround(run))];
}
