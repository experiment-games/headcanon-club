import { describe, expect, it } from 'vitest';
import { BLEND_STEPS, getPosture, POSE_FRAME_COUNTS, type Pose, STANDING_STILL } from './posture';

const FACING = 1;
const STRAIGHT = getPosture(STANDING_STILL, FACING);

function getFrames(pose: Pose) {
  return Array.from({ length: POSE_FRAME_COUNTS[pose] }, (_value, frame) =>
    getPosture({ ...STANDING_STILL, pose, frame, blend: BLEND_STEPS }, FACING),
  );
}

describe('postures', () => {
  it('start from standing up straight', () => {
    expect(getPosture({ ...STANDING_STILL, pose: 'walk', frame: 2 }, FACING)).toEqual(STRAIGHT);
    expect(getPosture({ ...STANDING_STILL, pose: 'wave', frame: 2 }, FACING)).toEqual(STRAIGHT);
  });

  it.each<Pose>(['rest', 'walk', 'dance', 'danceArmsUp'])('keep a foot on the floor in the pose %s', (pose) => {
    for (const { feet } of getFrames(pose)) {
      expect(Math.min(...feet.map(({ lift }) => lift))).toBeCloseTo(0);
    }
  });

  it('only move one arm to wave, and the other one to carry something', () => {
    const { arms } = getPosture({ ...STANDING_STILL, pose: 'wave', blend: BLEND_STEPS, reach: BLEND_STEPS }, FACING);
    const raisedArms = arms.filter(({ upper }) => upper.outward > 90);
    const holdingArms = arms.filter(({ fore }) => fore.forward > 45);

    expect(raisedArms).toHaveLength(1);
    expect(holdingArms).toHaveLength(1);
    expect(raisedArms[0]).not.toBe(holdingArms[0]);
  });
});
