import { shadeColour } from '../drawing/colour';
import type { ColouredBox } from '../drawing/turnedBoxes';
import type { Look, Vector } from '../types';
import { HAIR_STYLES } from './looks';
import { buildProp, type PropName } from './props';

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

export interface AvatarParts {
  body: ColouredBox[];
  /** The lower legs of someone seated. These are behind the seat when the avatar faces away from the camera. */
  hangingLegs: ColouredBox[];
}

type AddPart = (
  minX: number,
  minY: number,
  minZ: number,
  maxX: number,
  maxY: number,
  maxZ: number,
  colour: string,
) => void;

interface Arm {
  position: 'down' | 'raised' | 'halfOut' | 'out';
  /** How far it is swung forward. */
  swing: number;
}

/** How the limbs are held. Pairs are the limb on the low y side first, then the one on the high y side. */
interface Posture {
  bodyLift: number;
  legSwing: Vector;
  arms: [Arm, Arm];
}

const INK = '#221f3a';

const LEG_BOUNDS: Vector[] = [
  [0.3, 0.48],
  [0.52, 0.7],
];

const ARM_BOUNDS: Vector[] = [
  [0.16, 0.28],
  [0.72, 0.84],
];

/** Where the hand is when an arm is held out, above the bottom of the body. */
const HAND_X = 0.8;
const HALF_OUT_HAND_X = 0.66;
const HAND_HEIGHT = 8;
const HALF_OUT_HAND_HEIGHT = 5;

/** The arm on the side of the camera. The head hides the other one when it is raised. */
function getNearArm(facing: number): 0 | 1 {
  return facing >= 2 && facing <= 5 ? 0 : 1;
}

/** The arm that holds things. This leaves the near arm free to wave, unless the body would hide what is held. */
function getHoldingArm(facing: number): 0 | 1 {
  const nearArm = getNearArm(facing);
  const isFarHandHidden = facing === 4 || facing === 6;

  if (isFarHandHidden) {
    return nearArm;
  }

  return nearArm === 0 ? 1 : 0;
}

function getPosture({ pose, frame, reach }: Stance, facing: number): Posture {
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

function addHangingLegs(addPart: AddPart, look: Look): void {
  for (const [minY, maxY] of LEG_BOUNDS) {
    addPart(0.8, minY, -11, 0.98, maxY, -9, INK);
    addPart(0.8, minY, -9, 0.92, maxY, 0, look.pants);
  }
}

function addThighs(addPart: AddPart, look: Look): void {
  for (const [minY, maxY] of LEG_BOUNDS) {
    addPart(0.42, minY, 0, 0.92, maxY, 4, look.pants);
  }
}

function addStandingLegs(addPart: AddPart, look: Look, posture: Posture, bodyBottom: number): void {
  LEG_BOUNDS.forEach(([minY, maxY], i) => {
    const swing = posture.legSwing[i];
    const footLift = swing > 0 ? 1 : 0;
    addPart(0.4 + swing, minY, footLift, 0.68 + swing, maxY, 2 + footLift, INK);
    addPart(0.4 + swing, minY, 2 + footLift, 0.6 + swing, maxY, bodyBottom, look.pants);
  });
}

function addArms(addPart: AddPart, look: Look, posture: Posture, bodyBottom: number): void {
  ARM_BOUNDS.forEach(([minY, maxY], i) => {
    const { position, swing } = posture.arms[i];
    const back = 0.42 + swing;
    const front = 0.58 + swing;

    switch (position) {
      case 'raised':
        addPart(back, minY, bodyBottom + 9, front, maxY, bodyBottom + 12, look.shirt);
        addPart(back, minY, bodyBottom + 12, front, maxY, bodyBottom + 21, look.skin);
        break;

      case 'halfOut':
        addPart(back, minY, bodyBottom + 2, HALF_OUT_HAND_X + 0.06, maxY, bodyBottom + HALF_OUT_HAND_HEIGHT, look.skin);
        addPart(back, minY, bodyBottom + HALF_OUT_HAND_HEIGHT, front, maxY, bodyBottom + 12, look.shirt);
        break;

      case 'out':
        addPart(back, minY, bodyBottom + 5, HAND_X + 0.06, maxY, bodyBottom + HAND_HEIGHT, look.skin);
        addPart(back, minY, bodyBottom + HAND_HEIGHT, front, maxY, bodyBottom + 12, look.shirt);
        break;

      case 'down':
        addPart(back, minY, bodyBottom + 1, front, maxY, bodyBottom + 7, look.skin);
        addPart(back, minY, bodyBottom + 7, front, maxY, bodyBottom + 12, look.shirt);
        break;
    }
  });
}

function buildHeldProp(name: PropName, reach: Reach, facing: number, bodyBottom: number): ColouredBox[] {
  const [minY, maxY] = ARM_BOUNDS[getHoldingArm(facing)];
  const isHalfOut = reach === 1;

  return buildProp(name, {
    x: isHalfOut ? HALF_OUT_HAND_X : HAND_X,
    y: (minY + maxY) / 2,
    z: bodyBottom + (isHalfOut ? HALF_OUT_HAND_HEIGHT : HAND_HEIGHT),
  });
}

function addFace(addPart: AddPart, facing: number, headBottom: number, isBlinking: boolean): void {
  const eyeBottom = headBottom + 5;
  const eyeTop = eyeBottom + (isBlinking ? 1 : 2);

  if (facing < 3) {
    addPart(0.7, 0.34, eyeBottom, 0.72, 0.44, eyeTop, INK);
    addPart(0.7, 0.56, eyeBottom, 0.72, 0.66, eyeTop, INK);
    addPart(0.7, 0.46, headBottom + 2, 0.72, 0.54, headBottom + 3, '#b5524a');
  }

  // In profile, only the eye on the side that faces the camera is visible.
  if (facing === 3) {
    addPart(0.62, 0.28, eyeBottom, 0.7, 0.3, eyeTop, INK);
  }

  if (facing === 7) {
    addPart(0.62, 0.7, eyeBottom, 0.7, 0.72, eyeTop, INK);
  }
}

function addHair(addPart: AddPart, look: Look, headBottom: number, headTop: number): void {
  const hairStyle = HAIR_STYLES[look.style];

  switch (hairStyle) {
    case 'Mohawk':
      addPart(0.3, 0.44, headTop, 0.7, 0.56, headTop + 5, look.hair);
      break;

    case 'Beanie':
      addPart(0.26, 0.26, headTop, 0.74, 0.74, headTop + 4, look.hair);
      addPart(0.44, 0.44, headTop + 4, 0.56, 0.56, headTop + 7, '#f6efe2');
      break;

    case 'Curls':
      addPart(0.24, 0.24, headTop, 0.76, 0.76, headTop + 5, look.hair);
      addPart(0.2, 0.26, headBottom + 2, 0.3, 0.74, headTop, look.hair);
      addPart(0.3, 0.22, headBottom + 4, 0.62, 0.3, headTop, look.hair);
      addPart(0.3, 0.7, headBottom + 4, 0.62, 0.78, headTop, look.hair);
      break;

    default: {
      const backBottom = headBottom + (hairStyle === 'Long' ? -8 : 3);
      addPart(0.28, 0.28, headTop, 0.72, 0.72, headTop + 3, look.hair);
      addPart(0.24, 0.28, backBottom, 0.3, 0.72, headTop, look.hair);
      addPart(0.3, 0.26, headBottom + 6, 0.5, 0.3, headTop, look.hair);
      addPart(0.3, 0.7, headBottom + 6, 0.5, 0.74, headTop, look.hair);

      if (hairStyle === 'Bun') {
        addPart(0.26, 0.42, headTop + 3, 0.42, 0.58, headTop + 7, look.hair);
      }
    }
  }
}

function createPartAdder(parts: ColouredBox[]): AddPart {
  return (minX, minY, minZ, maxX, maxY, maxZ, colour) => {
    parts.push({ minX, minY, minZ, maxX, maxY, maxZ, colour });
  };
}

/** Builds an avatar from boxes. It looks towards +x, the facing only decides how much of the face is visible. */
export function buildAvatar(look: Look, facing: number, stance: Stance): AvatarParts {
  const { pose, frame, isSeated, reach, heldProp } = stance;
  const parts: AvatarParts = { body: [], hangingLegs: [] };
  const addPart = createPartAdder(parts.body);

  const posture = getPosture(stance, facing);
  const bodyBottom = isSeated ? 4 : 13 + posture.bodyLift;
  const headBottom = bodyBottom + 13;
  const headTop = headBottom + 10;

  if (isSeated) {
    addHangingLegs(createPartAdder(parts.hangingLegs), look);
    addThighs(addPart, look);
  } else {
    addStandingLegs(addPart, look, posture, bodyBottom);
  }

  // Body
  addPart(0.38, 0.28, bodyBottom, 0.62, 0.72, bodyBottom + 12, look.shirt);
  addArms(addPart, look, posture, bodyBottom);

  if (reach && heldProp) {
    parts.body.push(...buildHeldProp(heldProp, reach, facing, bodyBottom));
  }

  // Neck and head
  addPart(0.44, 0.44, bodyBottom + 12, 0.56, 0.56, headBottom, shadeColour(look.skin, -0.16));
  addPart(0.3, 0.3, headBottom, 0.7, 0.7, headTop, look.skin);
  addFace(addPart, facing, headBottom, pose === 'stand' && frame === 1);
  addHair(addPart, look, headBottom, headTop);

  return parts;
}
