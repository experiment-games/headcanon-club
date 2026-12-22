import type { Point, Point3D } from '../../types';

// How parts come out of a creature in a maze, such as the spare parts of a robot: they pop out in an arc, bounce twice,
// lie still for a moment, and then fly to the player faster and faster, like to a magnet. They first shy back a little,
// which makes the pull feel stronger. For players who asked for less movement, they glide without arcs.

/** How many frames it takes a part to tumble around once. */
export const TUMBLE_FRAME_COUNT = 4;

/** Where the middle of a part is, in pixels above the floor, when it lies still. */
export const PART_REST_HEIGHT = 5;

/** In seconds. */
export const DROP_TIMES = {
  pop: 0.5,
  bounce: 0.28,
  rest: 0.14,
  pull: 0.4,
};

const POP_HEIGHT = 16;
const BOUNCE_HEIGHTS = [4.5, 1.5];

/** The share of the bounce that the first hop takes. The second one is lower, so it is shorter. */
const FIRST_HOP = 0.62;

/** How far a part shies back before it is pulled, as a share of the way to the player. */
const SHY_BACK = 0.9;

/** How much higher than a straight line a part flies to the player, in pixels. */
const PULL_LIFT = 5;

/** How high a part is when the player catches it: about at their hands, in pixels. */
const CATCH_HEIGHT = 12;

/** How many times a part turns over each second while it flies. */
const TUMBLE_SPEED = 10;

/** How much later each next part is pulled, so that the player catches them one by one. */
const PULL_GAP = 0.08;

/** Where parts land around a creature, in tiles. */
const LANDING_REACH = [0.7, 1];

export interface Drop {
  /** Where it pops out: x and y in tiles, z in pixels. */
  from: Point3D;
  landing: Point;
  /** How much longer it lies still than the first part, in seconds. */
  wait: number;
}

export interface DropState {
  /** x and y in tiles, z in pixels above the floor. */
  point: Point3D;
  /** The frame of its tumble. */
  frame: number;
  isCaught: boolean;
}

/** Spreads parts evenly around a creature, so that none of them land on each other. */
export function placeDrops(from: Point3D, count: number, firstAngle = 0): Drop[] {
  return Array.from({ length: count }, (_value, i) => {
    const angle = firstAngle + (i / count) * Math.PI * 2;
    const reach = LANDING_REACH[i % LANDING_REACH.length];

    return {
      from,
      landing: { x: from.x + Math.cos(angle) * reach, y: from.y + Math.sin(angle) * reach },
      wait: i * PULL_GAP,
    };
  });
}

const mix = (from: number, to: number, share: number) => from + (to - from) * share;
const easeOut = (share: number) => 1 - (1 - share) ** 2;
const arc = (share: number) => 4 * share * (1 - share);

/** Starts by going back a little, and then speeds up. */
const easeInWithShyBack = (share: number) => (SHY_BACK + 1) * share ** 3 - SHY_BACK * share ** 2;

/** How high a part is in its two hops after it lands, in pixels above where it rests. */
function getHopHeight(share: number): number {
  return share < FIRST_HOP
    ? BOUNCE_HEIGHTS[0] * arc(share / FIRST_HOP)
    : BOUNCE_HEIGHTS[1] * arc((share - FIRST_HOP) / (1 - FIRST_HOP));
}

/** Where a part is, some seconds after it popped out. The catcher can move, so the end of its flight follows them. */
export function getDropState(
  { from, landing, wait }: Drop,
  seconds: number,
  catcher: Point,
  isCalm: boolean,
): DropState {
  const { pop, bounce, rest, pull } = DROP_TIMES;
  const tumble = (time: number) => Math.floor(time * TUMBLE_SPEED) % TUMBLE_FRAME_COUNT;
  const onFloor = { ...landing, z: PART_REST_HEIGHT };

  if (seconds < pop) {
    const share = seconds / pop;
    const height = isCalm ? 0 : POP_HEIGHT * arc(share);

    return {
      point: {
        x: mix(from.x, landing.x, easeOut(share)),
        y: mix(from.y, landing.y, easeOut(share)),
        z: mix(from.z, PART_REST_HEIGHT, share) + height,
      },
      frame: isCalm ? 0 : tumble(seconds),
      isCaught: false,
    };
  }

  if (seconds < pop + bounce) {
    const share = (seconds - pop) / bounce;
    const hop = isCalm ? 0 : getHopHeight(share);

    return { point: { ...onFloor, z: PART_REST_HEIGHT + hop }, frame: 0, isCaught: false };
  }

  const pulled = seconds - pop - bounce - rest - wait;

  if (pulled < 0) {
    return { point: onFloor, frame: 0, isCaught: false };
  }

  if (pulled < pull) {
    const time = pulled / pull;
    const share = isCalm ? time : easeInWithShyBack(time);

    return {
      point: {
        x: mix(landing.x, catcher.x, share),
        y: mix(landing.y, catcher.y, share),
        z: mix(PART_REST_HEIGHT, CATCH_HEIGHT, Math.max(0, share)) + (isCalm ? 0 : PULL_LIFT * arc(time)),
      },
      frame: isCalm ? 0 : tumble(pulled),
      isCaught: false,
    };
  }

  return { point: { ...catcher, z: CATCH_HEIGHT }, frame: 0, isCaught: true };
}

/** How long a part takes from popping out until it is caught, in seconds. */
export function getDropSeconds({ wait }: Drop): number {
  return DROP_TIMES.pop + DROP_TIMES.bounce + DROP_TIMES.rest + wait + DROP_TIMES.pull;
}
