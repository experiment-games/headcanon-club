import { randomBelow } from '../../random';
import { playBlip, playErrorBlip } from '../../sound';
import { type EaseRange, pickByEase } from '../level';

// The rules of fishing: the player holds the bait in front of a fish, waits while it nibbles, and pulls when it bites.
// Everything is in pixels of the water, and a depth is measured from the surface. Every fish goes back into the lake.

export const WATER = { width: 264, depth: 112 };

/** Where the line goes into the water. In winter, this is the middle of the hole in the ice. */
export const LINE_X = 148;

/** How deep the bait is while it hangs above the water, and how deep it can go. */
const BAIT_REST = -24;
const BAIT_TOP = 16;
const BAIT_BOTTOM = WATER.depth - 16;
const BAIT_SPEED = 150;
const REEL_SPEED = 130;

/** All kinds are as likely and worth as much, because nothing is rare here. */
export const FISH_KIND_COUNT = 4;
const FISH_COUNT = 5;
const FISH_TOP = 28;
const FISH_BOTTOM = WATER.depth - 26;

/** How far the mouth of a fish is from its middle. */
export const MOUTH_DISTANCE = 13;

/** How far outside of the picture fish turn around. */
export const SIDE_MARGIN = 19;

const SWIM_SPEED: EaseRange = { veryHard: 72, hard: 50, easy: 22 };
const FLEE_SPEED = 150;

/** How far fish go up and down while they swim. */
const WAVE_HEIGHT: EaseRange = { veryHard: 14, hard: 9, easy: 0 };
const WAVES_PER_SECOND = 0.3;

/** How far above or below a fish the bait can be for the fish to notice it. */
const REACH: EaseRange = { veryHard: 3.5, hard: 5, easy: 14 };

/** How close to the line the mouth of a fish has to be. It is more than a fish swims in one step of time. */
const MOUTH_REACH = 2;

/** A fish nibbles at least once, so that pulling all the time never works. */
const MOST_NIBBLES: EaseRange = { veryHard: 5, hard: 3, medium: 2, easy: 1 };
const SHORTEST_NIBBLE_SECONDS = 0.5;
const EXTRA_NIBBLE_SECONDS = 0.7;

/** How long a fish holds on to the bait. */
const BITE_SECONDS: EaseRange = { veryHard: 0.4, hard: 0.45, medium: 0.75, easy: 1.6 };

const RELEASE_SECONDS = 1.2;

/** Short enough for no fish to skip over the line. */
const STEP_OF_TIME = 1 / 60;

export interface Fish {
  kind: number;
  x: number;
  /** Without the waves that it makes. */
  depth: number;
  direction: 1 | -1;
  /** Since it came into the picture. */
  seconds: number;
  isFleeing: boolean;
}

/** A fish that is busy with the bait. */
interface Visitor {
  fish: Fish;
  nibblesLeft: number;
  /** Whether it has the bait in its mouth, which is the moment to pull. */
  isBiting: boolean;
  /** Until it nibbles again or bites, or until it lets go. */
  secondsLeft: number;
  secondsSinceNibble: number;
}

export interface Lake {
  /** The bait waits above the water for the player, before every cast. */
  phase: 'ready' | 'fishing' | 'caught' | 'missed' | 'released';
  /** Since the phase started. */
  seconds: number;
  fish: Fish[];
  baitDepth: number;
  targetDepth: number;
  visitor: Visitor | null;
  /** The fish on the hook, or the one that was just let go. */
  caughtFish: Fish | null;
}

/** Something that went well or wrong for the player. */
export type LakeEvent = 'caught' | 'missed';

function createFish(x: number, direction: Fish['direction']): Fish {
  return {
    kind: randomBelow(FISH_KIND_COUNT),
    x,
    depth: FISH_TOP + Math.random() * (FISH_BOTTOM - FISH_TOP),
    direction,
    seconds: Math.random() * 10,
    isFleeing: false,
  };
}

/** Creates a fish that comes in from one of the sides. */
function createNewcomer(): Fish {
  return Math.random() < 0.5 ? createFish(-SIDE_MARGIN, 1) : createFish(WATER.width + SIDE_MARGIN, -1);
}

export function createLake(): Lake {
  return {
    phase: 'ready',
    seconds: 0,
    fish: Array.from({ length: FISH_COUNT }, () => createFish(Math.random() * WATER.width, randomBelow(2) ? 1 : -1)),
    baitDepth: BAIT_REST,
    targetDepth: WATER.depth / 2,
    visitor: null,
    caughtFish: null,
  };
}

function enterPhase(lake: Lake, phase: Lake['phase']): void {
  Object.assign(lake, { phase, seconds: 0 });
}

export function getFishDepth({ depth, seconds }: Fish, ease: number): number {
  return depth + Math.sin(seconds * WAVES_PER_SECOND * Math.PI * 2) * pickByEase(WAVE_HEIGHT, ease);
}

/** How far above and below the bait a fish notices it. */
export function getReach(ease: number): number {
  return pickByEase(REACH, ease);
}

/** Sends the bait to a depth. */
export function aimAt(lake: Lake, depth: number): void {
  lake.targetDepth = Math.max(BAIT_TOP, Math.min(BAIT_BOTTOM, depth));
}

/** Turns a fish away from the line. It swims off, and another one comes in its place. */
function scareFish(fish: Fish): void {
  fish.isFleeing = true;
  fish.direction = fish.direction === 1 ? -1 : 1;
}

function catchFish(lake: Lake, fish: Fish): void {
  lake.fish = lake.fish.filter((other) => other !== fish);
  Object.assign(lake, { visitor: null, caughtFish: fish });
  enterPhase(lake, 'caught');
  playBlip(587, 0.1);
}

function missFish(lake: Lake, fish: Fish): void {
  scareFish(fish);
  lake.visitor = null;
  enterPhase(lake, 'missed');
  playErrorBlip();
}

/** What a click does: throw in the bait, or pull. Pulling does nothing while there is no fish at the bait. */
export function press(lake: Lake): void {
  const { phase, visitor } = lake;

  if (phase === 'ready') {
    enterPhase(lake, 'fishing');
    playBlip(220, 0.08);
  } else if (visitor?.isBiting) {
    catchFish(lake, visitor.fish);
  } else if (visitor) {
    missFish(lake, visitor.fish);
  }
}

function moveBait(lake: Lake, depth: number, distance: number): void {
  lake.baitDepth += Math.max(-distance, Math.min(distance, depth - lake.baitDepth));
}

function moveFish(lake: Lake, ease: number, seconds: number): void {
  const swimSpeed = pickByEase(SWIM_SPEED, ease);

  lake.fish = lake.fish.map((fish) => {
    if (fish === lake.visitor?.fish) {
      return fish;
    }

    fish.seconds += seconds;
    fish.x += fish.direction * (fish.isFleeing ? FLEE_SPEED : swimSpeed) * seconds;
    const isGone = fish.direction === 1 ? fish.x > WATER.width + SIDE_MARGIN : fish.x < -SIDE_MARGIN;

    return isGone ? createNewcomer() : fish;
  });
}

function isAtBait(fish: Fish, { baitDepth }: Lake, ease: number): boolean {
  const mouthX = fish.x + fish.direction * MOUTH_DISTANCE;
  const isNear = Math.abs(mouthX - LINE_X) <= MOUTH_REACH;

  return !fish.isFleeing && isNear && Math.abs(getFishDepth(fish, ease) - baitDepth) <= getReach(ease);
}

function pickNibbleSeconds(): number {
  return SHORTEST_NIBBLE_SECONDS + Math.random() * EXTRA_NIBBLE_SECONDS;
}

function welcomeVisitor(lake: Lake, ease: number): void {
  const fish = lake.fish.find((candidate) => isAtBait(candidate, lake, ease));

  if (fish) {
    lake.visitor = {
      fish,
      nibblesLeft: 1 + randomBelow(Math.round(pickByEase(MOST_NIBBLES, ease))),
      isBiting: false,
      secondsLeft: pickNibbleSeconds(),
      secondsSinceNibble: Infinity,
    };
  }
}

/** Lets a fish nibble, bite, and get away if the player is too late. */
function updateVisitor(lake: Lake, visitor: Visitor, ease: number, seconds: number): void {
  visitor.secondsLeft -= seconds;
  visitor.secondsSinceNibble += seconds;

  if (visitor.secondsLeft > 0) {
    return;
  }

  if (visitor.isBiting) {
    missFish(lake, visitor.fish);
  } else if (visitor.nibblesLeft > 0) {
    Object.assign(visitor, { secondsLeft: pickNibbleSeconds(), secondsSinceNibble: 0 });
    visitor.nibblesLeft--;
    playBlip(330, 0.04, 0.03);
  } else {
    Object.assign(visitor, { isBiting: true, secondsLeft: pickByEase(BITE_SECONDS, ease) });
    playBlip(740, 0.12);
  }
}

function updateFishing(lake: Lake, ease: number, seconds: number): void {
  if (lake.visitor) {
    updateVisitor(lake, lake.visitor, ease, seconds);
  } else {
    moveBait(lake, lake.targetDepth, BAIT_SPEED * seconds);
    welcomeVisitor(lake, ease);
  }
}

/** Pulls the line out of the water. Returns whether it is all the way up. */
function reelIn(lake: Lake, seconds: number): boolean {
  moveBait(lake, BAIT_REST, REEL_SPEED * seconds);

  return lake.baitDepth === BAIT_REST;
}

function updateStep(lake: Lake, ease: number, seconds: number): LakeEvent | null {
  lake.seconds += seconds;
  moveFish(lake, ease, seconds);

  switch (lake.phase) {
    case 'fishing':
      updateFishing(lake, ease, seconds);

      return null;

    case 'caught':
      if (reelIn(lake, seconds)) {
        enterPhase(lake, 'released');

        return 'caught';
      }

      return null;

    case 'missed':
      if (reelIn(lake, seconds)) {
        enterPhase(lake, 'ready');

        return 'missed';
      }

      return null;

    case 'released':
      if (lake.seconds > RELEASE_SECONDS) {
        lake.caughtFish = null;
        lake.fish.push(createNewcomer());
        enterPhase(lake, 'ready');
      }

      return null;

    default:
      return null;
  }
}

/** Moves the game forward in time. Returns everything that went well or wrong for the player. */
export function updateLake(lake: Lake, ease: number, seconds: number): LakeEvent[] {
  const stepCount = Math.ceil(seconds / STEP_OF_TIME);

  return Array.from({ length: stepCount }, () => updateStep(lake, ease, seconds / stepCount)).filter(
    (event) => event !== null,
  );
}
