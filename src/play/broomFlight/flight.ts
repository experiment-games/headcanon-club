import type { Point } from '../../types';
import { type EaseRange, pickByEase } from '../level';

// The rules of a flight through rings of cloud. Places are across the sky in front of the player, with 0,0 in the
// middle. A distance of 1 is where the player is, and at 2 everything looks half as large.

/** How far the player can go from the middle. */
export const REACH: Point = { x: 90, y: 42 };

/** How many rings the player has to go through for a task. Missing one only means that it takes longer. */
export const RINGS_PER_FLIGHT = 6;

/** Where rings appear, and where they are gone. */
const FIRST_DISTANCE = 7;
const LAST_DISTANCE = 0.35;

/** How long a ring takes to get to the player. */
const APPROACH_SECONDS: EaseRange = { veryHard: 2.8, hard: 3.4, medium: 4.2, easy: 5.6 };

/** How long it takes from one ring to the next. */
const RING_SECONDS: EaseRange = { veryHard: 0.95, hard: 1.15, medium: 1.5, easy: 2 };

/** The size of a ring, from its middle to its edge. */
const RING_RADIUS: EaseRange = { veryHard: 13, hard: 16, medium: 21, easy: 31 };

/** How far a ring can be from the one before it. */
const RING_STEP: EaseRange = { veryHard: 80, hard: 70, medium: 58, easy: 46 };

/** How far rings drift to both sides on their way, and how fast. Pointing at one once is not enough then. */
const DRIFT: EaseRange = { veryHard: 40, hard: 30, medium: 13, easy: 0 };
const DRIFT_SPEED = 2.3;

/** How fast the broom goes to where the player points: the share of the way per second, and at most this far. */
const STEERING = 9;
const MAXIMUM_SPEED = 320;

/** Waits next to the player, where they can see it and fly to it before they start. */
const FIRST_RING = { x: 78, y: -18, distance: 3 };

export interface Ring extends Point {
  /** The middle of its drift, how far it goes from there, and where in that it is. */
  middleX: number;
  drift: number;
  phase: number;
  distance: number;
  radius: number;
  /** What happened when it got to the player. */
  state: 'ahead' | 'hit' | 'missed';
}

export interface Flight {
  /** It hangs still until the player is ready. */
  isStarted: boolean;
  x: number;
  y: number;
  target: Point;
  /** Sideways, for which way the broom leans. */
  speed: number;
  /** From far away to close by. */
  rings: Ring[];
  /** How many rings of this task the player went through. */
  hitCount: number;
  secondsSinceRing: number;
  /** How far the player has flown, for everything that goes by. It is in the same measure as the distance of rings. */
  travelled: number;
}

export type FlightEvent = 'hit' | 'missed' | 'finished';

function clamp(value: number, limit: number): number {
  return Math.max(-limit, Math.min(limit, value));
}

/** Picks a place not too far from the previous ring, and never so close to it that there is nothing to do. */
function createRing(previous: Point, ease: number): Ring {
  const step = pickByEase(RING_STEP, ease) * (0.55 + Math.random() * 0.45);
  const angle = Math.random() * Math.PI * 2;
  const drift = pickByEase(DRIFT, ease);
  const limit: Point = { x: REACH.x - 8 - drift, y: REACH.y - 8 };
  let stepX = Math.cos(angle) * step;

  // Away from the sides, or it would end up close to the previous ring after all.
  if (Math.abs(previous.x + stepX) > limit.x) {
    stepX = -stepX;
  }

  const middleX = clamp(previous.x + stepX, limit.x);

  return {
    x: middleX,
    middleX,
    drift,
    phase: Math.random() * Math.PI * 2,
    y: clamp(previous.y + Math.sin(angle) * step * 0.6, limit.y),
    distance: FIRST_DISTANCE,
    radius: pickByEase(RING_RADIUS, ease),
    state: 'ahead',
  };
}

export function createFlight(ease: number): Flight {
  const firstRing = { ...createRing({ x: 0, y: 0 }, ease), ...FIRST_RING, middleX: FIRST_RING.x, drift: 0 };

  return {
    isStarted: false,
    x: 0,
    y: 0,
    target: { x: 0, y: 0 },
    speed: 0,
    rings: [firstRing],
    hitCount: 0,
    secondsSinceRing: 0,
    travelled: 0,
  };
}

export function steerTo(flight: Flight, { x, y }: Point): void {
  flight.target = { x: clamp(x, REACH.x), y: clamp(y, REACH.y) };
}

export function start(flight: Flight): void {
  flight.isStarted = true;
}

function steer(flight: Flight, seconds: number): void {
  const deltaX = flight.target.x - flight.x;
  const deltaY = flight.target.y - flight.y;
  const distance = Math.hypot(deltaX, deltaY);
  const step = Math.min(distance, distance * STEERING * seconds, MAXIMUM_SPEED * seconds);
  const share = distance ? step / distance : 0;
  flight.x += deltaX * share;
  flight.y += deltaY * share;
  flight.speed = seconds ? (deltaX * share) / seconds : 0;
}

/** Whether the player goes through a ring that is right there. */
function isThrough({ x, y }: Point, ring: Ring): boolean {
  return Math.hypot(x - ring.x, y - ring.y) <= ring.radius;
}

/** Moves everything forward in time, and returns what happened. */
export function updateFlight(flight: Flight, ease: number, seconds: number): FlightEvent[] {
  const events: FlightEvent[] = [];
  steer(flight, seconds);

  if (!flight.isStarted) {
    return events;
  }

  const step = ((FIRST_DISTANCE - 1) / pickByEase(APPROACH_SECONDS, ease)) * seconds;
  flight.travelled += step;
  flight.secondsSinceRing += seconds;

  for (const ring of flight.rings) {
    ring.distance -= step;
    ring.phase += DRIFT_SPEED * seconds;
    ring.x = ring.middleX + Math.sin(ring.phase) * ring.drift;

    if (ring.state !== 'ahead' || ring.distance > 1) {
      continue;
    }

    ring.state = isThrough(flight, ring) ? 'hit' : 'missed';
    events.push(ring.state);

    if (ring.state === 'hit' && ++flight.hitCount === RINGS_PER_FLIGHT) {
      flight.hitCount = 0;
      events.push('finished');
    }
  }

  flight.rings = flight.rings.filter(({ distance }) => distance > LAST_DISTANCE);

  if (flight.secondsSinceRing >= pickByEase(RING_SECONDS, ease)) {
    flight.secondsSinceRing = 0;
    flight.rings.unshift(createRing(flight.rings[0] ?? flight, ease));
  }

  return events;
}
