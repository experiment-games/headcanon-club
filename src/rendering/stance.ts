import { BLEND_STEPS, POSE_FRAME_COUNTS, type Stance, STANDING_STILL } from '../avatar/posture';
import type { Character } from '../types';
import { getPoseProgress } from '../world/animation';

const BLINK_CYCLE_SECONDS = 3.7;
const BLINK_SECONDS = 0.13;
const BREATH_SECONDS = 3.2;

/** Gets how an avatar holds itself right now, in as many different ways as there are sprites for. */
export function getStance(character: Character): Stance {
  const { animation, animationTime, armReach, heldProp } = character;
  const blend = Math.round(animation.blend * BLEND_STEPS);
  const isCalm = blend === 0 || animation.pose === 'rest';

  const stance: Stance = {
    ...STANDING_STILL,
    reach: Math.round(armReach * BLEND_STEPS),
    heldProp,
    isSeated: animation.isSeated,
    isBlinking: isCalm && animationTime % BLINK_CYCLE_SECONDS < BLINK_SECONDS,
    isBreathingIn: isCalm && animationTime % BREATH_SECONDS < BREATH_SECONDS * 0.45,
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
