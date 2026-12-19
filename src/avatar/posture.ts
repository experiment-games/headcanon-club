import type { Vector } from '../types';
import type { PropName } from './props';

export type Pose = 'stand' | 'walk' | 'dance' | 'wave';

/** How far an arm is held out: not at all, halfway or completely. */
export type Reach = 0 | 1 | 2;

/** Everything about how an avatar holds itself. */
export interface Stance {
  pose: Pose;
  frame: number;
  isSeated: boolean;
  reach: Reach;
  heldProp: PropName | null;
}

export const STANDING_STILL: Stance = { pose: 'stand', frame: 0, isSeated: false, reach: 0, heldProp: null };

interface Arm {
  position: 'down' | 'raised' | 'halfOut' | 'out';
  /** How far it is swung forward. */
  swing: number;
}

/** How the limbs are held. Pairs are the limb on the low y side first, then the one on the high y side. */
export interface Posture {
  bodyLift: number;
  legSwing: Vector;
  arms: [Arm, Arm];
}

/** The arm on the side of the camera. The head hides the other one when it is raised. */
function getNearArm(facing: number): 0 | 1 {
  return facing >= 2 && facing <= 5 ? 0 : 1;
}

/** The arm that holds things. This leaves the near arm free to wave, unless the body would hide what is held. */
export function getHoldingArm(facing: number): 0 | 1 {
  const nearArm = getNearArm(facing);
  const isFarHandHidden = facing === 4 || facing === 6;

  if (isFarHandHidden) {
    return nearArm;
  }

  return nearArm === 0 ? 1 : 0;
}

export function getPosture({ pose, frame, reach }: Stance, facing: number): Posture {
  const [firstArm, secondArm]: [Arm, Arm] = [
    { position: 'down', swing: 0 },
    { position: 'down', swing: 0 },
  ];
  const posture: Posture = { bodyLift: 0, legSwing: [0, 0], arms: [firstArm, secondArm] };
  const nearArm = posture.arms[getNearArm(facing)];
  const holdingArm = posture.arms[getHoldingArm(facing)];

  if (pose === 'walk') {
    posture.bodyLift = frame % 2;

    if (frame === 0) {
      posture.legSwing = [0.12, -0.12];
      firstArm.swing = -0.1;
      secondArm.swing = 0.1;
    }

    if (frame === 2) {
      posture.legSwing = [-0.12, 0.12];
      firstArm.swing = 0.1;
      secondArm.swing = -0.1;
    }
  }

  if (pose === 'dance') {
    posture.bodyLift = frame % 2;
    firstArm.position = frame < 2 ? 'raised' : 'down';
    secondArm.position = frame === 1 || frame === 2 ? 'raised' : 'down';
  }

  if (pose === 'wave') {
    const otherArm = nearArm === firstArm ? secondArm : firstArm;
    const wavingArm = reach && holdingArm === nearArm ? otherArm : nearArm;
    wavingArm.position = 'raised';
    wavingArm.swing = frame ? 0.08 : -0.02;
  }

  if (reach) {
    holdingArm.position = reach === 1 ? 'halfOut' : 'out';
    holdingArm.swing = 0;
  }

  return posture;
}
