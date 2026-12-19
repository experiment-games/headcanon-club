import { describe, expect, it } from 'vitest';
import { wear } from '../clothing/wardrobe';
import { TILE_LENGTH } from '../config';
import { createSculptor } from '../drawing/solids';
import type { Point3D } from '../types';
import { BROOM_STICK, buildAvatar } from './avatarParts';
import { BODY_SHAPES } from './bodyShapes';
import { BLEND_STEPS, POSE_FRAME_COUNTS, STANDING_STILL } from './posture';

const SKIN = '#c98d63';

/** The size of a hand, which is smaller than the head. In tiles. */
const HAND_RADIUS = 0.085;

/** How far the middle of a hand can be from that of the stick while it still touches it, in pixels. */
const GRIP = 3;

/** Where the hands and the corners of the stick are, for someone on a broom. */
function build(body: number, frame: number): { hands: Point3D[]; stick: Point3D[] } {
  const { model, sculptor } = createSculptor();
  const look = { body, skin: SKIN, hair: '#2b2238', style: 0, clothes: wear({ longSleeves: '#3f7fe0' }) };
  buildAvatar(sculptor, look, 1, { ...STANDING_STILL, pose: 'fly', frame, blend: BLEND_STEPS });
  const centres = model.solids.flatMap(({ colour, curve }) =>
    colour === SKIN && curve?.radii.x === HAND_RADIUS ? [curve.centre] : [],
  );

  return {
    hands: centres.filter((centre, i) => centres.indexOf(centre) === i),
    stick: model.hulls
      .filter(({ colour }) => colour === BROOM_STICK)
      .flatMap(({ panels }) => panels.flatMap(({ corners }) => corners)),
  };
}

/** How far a hand is above the middle of the stick and to the side of it, in pixels. */
function compareWithStick(hand: Point3D, stick: Point3D[]): { above: number; aside: number } {
  const getMiddle = (points: Point3D[]): Point3D => ({
    x: points.reduce((sum, { x }) => sum + x, 0) / points.length,
    y: points.reduce((sum, { y }) => sum + y, 0) / points.length,
    z: points.reduce((sum, { z }) => sum + z, 0) / points.length,
  });
  const middleX = getMiddle(stick).x;
  const back = getMiddle(stick.filter(({ x }) => x < middleX));
  const front = getMiddle(stick.filter(({ x }) => x > middleX));
  const height = back.z + ((hand.x - back.x) / (front.x - back.x)) * (front.z - back.z);

  return { above: hand.z - height, aside: (hand.y - back.y) * TILE_LENGTH };
}

describe('someone on a broom', () => {
  it.each([...BODY_SHAPES.keys()])('has both hands on the stick, with body %i', (body) => {
    for (let frame = 0; frame < POSE_FRAME_COUNTS.fly; frame++) {
      const { hands, stick } = build(body, frame);
      const reach = Math.max(...stick.map(({ x }) => x));

      expect(hands).toHaveLength(2);

      for (const hand of hands) {
        const { above, aside } = compareWithStick(hand, stick);

        // Hands lie on top of the stick, and don't hang below it.
        expect(above, `frame ${frame}`).toBeGreaterThanOrEqual(0);
        expect(Math.hypot(above, aside), `frame ${frame}`).toBeLessThanOrEqual(GRIP);
        expect(hand.x).toBeLessThan(reach);
      }
    }
  });
});
