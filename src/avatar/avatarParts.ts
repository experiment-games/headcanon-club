import type { Sculptor } from '../drawing/solids';
import type { Look, Point3D, Vector } from '../types';
import { addFace } from './face';
import { addHair } from './hair';
import { HEAD_FORM, HEAD_RADII } from './head';
import { getHoldingArm, getPosture, type Posture, type Stance } from './posture';
import { PROPS } from './props';

/**
 * The layers of an avatar. The lower legs of someone seated are on their own, because they are behind the seat when the
 * avatar faces away from the camera.
 */
export const HANGING_LEGS_LAYER = 0;
export const BODY_LAYER = 1;

const SHOES = '#3a3658';

const LEG_LENGTH = 12;
const TORSO_HEIGHT = 12;
const SEATED_HEIGHT = 4;

/** How far shoes stick out in front of the leg, in tiles. */
const TOE_LENGTH = 0.06;

const LEG_SHAPE = { chamfer: 0.035 };
const ARM_SHAPE = { chamfer: 0.032 };
const TORSO_SHAPE = { chamfer: 0.05 };

const LEG_BOUNDS: Vector[] = [
  [0.29, 0.49],
  [0.51, 0.71],
];

const ARM_BOUNDS: Vector[] = [
  [0.14, 0.28],
  [0.72, 0.86],
];

/** Where the hand is when an arm is held out, above the bottom of the body. */
const HAND_X = 0.8;
const HALF_OUT_HAND_X = 0.66;
const HAND_HEIGHT = 8;
const HALF_OUT_HAND_HEIGHT = 5;

function addHangingLegs({ startShape, addBox }: Sculptor, look: Look): void {
  for (const [minY, maxY] of LEG_BOUNDS) {
    startShape(HANGING_LEGS_LAYER);
    addBox(0.79, minY, -8, 0.95, maxY, 0, look.pants, LEG_SHAPE);
    startShape(HANGING_LEGS_LAYER);
    addBox(0.79, minY, -10, 0.95 + TOE_LENGTH, maxY, -8, SHOES, LEG_SHAPE);
  }
}

function addThighs({ startShape, addBox }: Sculptor, look: Look): void {
  for (const [minY, maxY] of LEG_BOUNDS) {
    startShape(BODY_LAYER);
    addBox(0.42, minY, 0, 0.95, maxY, SEATED_HEIGHT, look.pants, LEG_SHAPE);
  }
}

function addStandingLegs({ startShape, addBox }: Sculptor, look: Look, posture: Posture, bodyBottom: number): void {
  LEG_BOUNDS.forEach(([minY, maxY], i) => {
    const swing = posture.legSwing[i];
    const lift = swing > 0 ? 1 : 0;
    const back = 0.4 + swing;
    const front = 0.61 + swing;
    startShape(BODY_LAYER);
    addBox(back, minY, lift + 2, front, maxY, bodyBottom + 1, look.pants, LEG_SHAPE);
    startShape(BODY_LAYER);
    addBox(back, minY, lift, front + TOE_LENGTH, maxY, lift + 2, SHOES, LEG_SHAPE);
  });
}

function addTorso({ startShape, addBox }: Sculptor, look: Look, bodyBottom: number): void {
  const shoulder = bodyBottom + TORSO_HEIGHT;
  startShape(BODY_LAYER);
  addBox(0.37, 0.28, bodyBottom, 0.63, 0.72, bodyBottom + 2, look.pants, TORSO_SHAPE);
  startShape(BODY_LAYER);
  addBox(0.36, 0.27, bodyBottom + 2, 0.64, 0.73, shoulder - 2, look.shirt, TORSO_SHAPE);
  addBox(0.36, 0.27, shoulder - 2, 0.64, 0.73, shoulder, look.shirt, { ...TORSO_SHAPE, taper: 0.04 });
}

function addArms({ startShape, addBox, addBall }: Sculptor, look: Look, posture: Posture, bodyBottom: number): void {
  const shoulder = bodyBottom + TORSO_HEIGHT;
  const { skin, shirt } = look;

  ARM_BOUNDS.forEach(([minY, maxY], i) => {
    const { position, swing } = posture.arms[i];
    const back = 0.43 + swing;
    const front = 0.57 + swing;
    const addHand = (x: number, z: number) =>
      addBall({ x, y: (minY + maxY) / 2, z }, { x: 0.085, y: 0.08, z: 2.2 }, skin);
    startShape(BODY_LAYER);

    switch (position) {
      case 'raised':
        addBox(back, minY, shoulder - 3, front, maxY, shoulder + 2, shirt, ARM_SHAPE);
        addBox(back, minY, shoulder + 2, front, maxY, shoulder + 8, skin, ARM_SHAPE);
        addHand(0.5 + swing, shoulder + 9);
        break;

      case 'halfOut':
        addBox(back, minY, bodyBottom + HALF_OUT_HAND_HEIGHT, front, maxY, shoulder - 1, shirt, ARM_SHAPE);
        addBox(
          back,
          minY,
          bodyBottom + 2,
          HALF_OUT_HAND_X + 0.06,
          maxY,
          bodyBottom + HALF_OUT_HAND_HEIGHT,
          skin,
          ARM_SHAPE,
        );
        break;

      case 'out':
        addBox(back, minY, bodyBottom + HAND_HEIGHT, front, maxY, shoulder - 1, shirt, ARM_SHAPE);
        addBox(back, minY, bodyBottom + 5, HAND_X + 0.06, maxY, bodyBottom + HAND_HEIGHT, skin, ARM_SHAPE);
        break;

      case 'down':
        addBox(back, minY, shoulder - 6, front, maxY, shoulder - 1, shirt, ARM_SHAPE);
        addBox(back, minY, bodyBottom + 3, front, maxY, shoulder - 6, skin, ARM_SHAPE);
        addHand(0.5 + swing, bodyBottom + 2.2);
        break;
    }

    // A round shoulder
    addBox(back, minY, shoulder - 1, front, maxY, shoulder, shirt, { ...ARM_SHAPE, taper: 0.025 });
  });
}

function addHeldProp(sculptor: Sculptor, { reach, heldProp }: Stance, facing: number, bodyBottom: number): void {
  if (!reach || !heldProp) {
    return;
  }

  const [minY, maxY] = ARM_BOUNDS[getHoldingArm(facing)];
  const isHalfOut = reach === 1;
  sculptor.startShape(BODY_LAYER);

  PROPS[heldProp](sculptor, {
    x: isHalfOut ? HALF_OUT_HAND_X : HAND_X,
    y: (minY + maxY) / 2,
    z: bodyBottom + (isHalfOut ? HALF_OUT_HAND_HEIGHT : HAND_HEIGHT),
  });
}

/** Builds an avatar that looks towards +x. The facing only decides how the face is drawn, and which arm does things. */
export function buildAvatar(sculptor: Sculptor, look: Look, facing: number, stance: Stance): void {
  const { startShape, addBall } = sculptor;
  const posture = getPosture(stance, facing);
  const bodyBottom = stance.isSeated ? SEATED_HEIGHT : LEG_LENGTH + posture.bodyLift;
  const head: Point3D = { x: 0.5, y: 0.5, z: bodyBottom + TORSO_HEIGHT + HEAD_RADII.z - 1 };

  if (stance.isSeated) {
    addHangingLegs(sculptor, look);
    addThighs(sculptor, look);
  } else {
    addStandingLegs(sculptor, look, posture, bodyBottom);
  }

  addTorso(sculptor, look, bodyBottom);
  addArms(sculptor, look, posture, bodyBottom);
  addHeldProp(sculptor, stance, facing, bodyBottom);

  startShape(BODY_LAYER);
  addBall(head, HEAD_RADII, look.skin, {}, HEAD_FORM);
  addFace(sculptor, look, head, facing, stance.pose === 'stand' && stance.frame === 1);

  startShape(BODY_LAYER);
  addHair(sculptor, look, head);
}
