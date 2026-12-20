import { ANIMAL_FRAME_COUNTS, type AnimalStance } from '../avatar/animals';
import { BLEND_STEPS, POSE_FRAME_COUNTS, type Stance, STANDING_STILL } from '../avatar/posture';
import type { Character } from '../types';
import { getPoseProgress } from '../world/animation';
import { getGround, isWater } from '../world/roomShapes';
import { room } from '../world/state';

const BLINK_CYCLE_SECONDS = 3.7;
const BLINK_SECONDS = 0.13;
const BREATH_SECONDS = 3.2;

const WAGS_PER_SECOND = 0.9;
const HAPPY_WAGS_PER_SECOND = 9;
const STROKES_PER_SECOND = 3.5;
const HOPS_PER_SECOND = 2.5;
const HOP_HEIGHT = 5;

/** Frames of a walking animal for every time that the walk of an avatar repeats. */
const ANIMAL_STEPS_PER_POSE = 8;

function isBlinking({ animationTime }: Character): boolean {
  return animationTime % BLINK_CYCLE_SECONDS < BLINK_SECONDS;
}

/** How far an animal is above the floor, in pixels. A happy one jumps. */
export function getHopHeight({ kind, gesture, animationTime }: Character): number {
  const isJumping = kind === 'animal' && gesture === 'wave';

  return isJumping ? Math.abs(Math.sin(animationTime * HOPS_PER_SECOND * Math.PI)) * HOP_HEIGHT : 0;
}

function isInWater({ x, y, nextTile }: Character): boolean {
  const isOnWater = isWater(getGround(room.shape, x, y));

  return isOnWater && (!nextTile || isWater(getGround(room.shape, nextTile.x, nextTile.y)));
}

/** Animals sit down as soon as they have nowhere to go, and wag their tail faster when they are happy. */
export function getAnimalStance(animal: Character): AnimalStance {
  if (isInWater(animal)) {
    const frame = Math.floor(animal.animationTime * STROKES_PER_SECOND) % ANIMAL_FRAME_COUNTS.swim;

    return { pose: 'swim', frame, isBlinking: false };
  }

  if (animal.nextTile) {
    const frame = Math.floor(getPoseProgress(animal) * ANIMAL_STEPS_PER_POSE) % ANIMAL_FRAME_COUNTS.walk;

    return { pose: 'walk', frame, isBlinking: false };
  }

  const isHappy = animal.gesture === 'wave';
  const wagsPerSecond = isHappy ? HAPPY_WAGS_PER_SECOND : WAGS_PER_SECOND;
  const pose = isHappy ? 'stand' : 'sit';

  return {
    pose,
    frame: Math.floor(animal.animationTime * wagsPerSecond) % ANIMAL_FRAME_COUNTS[pose],
    isBlinking: isHappy || isBlinking(animal),
  };
}

/** Gets how an avatar holds itself right now, in as many different ways as there are sprites for. */
export function getStance(character: Character): Stance {
  const { animation, animationTime, armReach, heldProp, isSkating } = character;
  const blend = Math.round(animation.blend * BLEND_STEPS);
  const isStill = blend === 0;

  const stance: Stance = {
    ...STANDING_STILL,
    reach: Math.round(armReach * BLEND_STEPS),
    heldProp,
    isSeated: animation.isSeated,
    isBlinking: isStill && isBlinking(character),
    isBreathingIn: isStill && animationTime % BREATH_SECONDS < BREATH_SECONDS * 0.45,
    hasSkates: isSkating,
  };

  if (!blend) {
    return stance;
  }

  const frameCount = POSE_FRAME_COUNTS[animation.pose];

  return {
    ...stance,
    blend,
    pose: animation.pose,
    frame: Math.floor(getPoseProgress(character) * frameCount) % frameCount,
  };
}
