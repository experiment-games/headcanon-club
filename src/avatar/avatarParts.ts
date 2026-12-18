import { shadeColour } from '../drawing/colour';
import type { ColouredBox } from '../drawing/turnedBoxes';
import type { Look, Vector } from '../types';
import { HAIR_STYLES } from './looks';

export type Pose = 'stand' | 'walk' | 'dance' | 'wave' | 'sit';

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

/** How the limbs are held. Pairs are the limb on the low y side first, then the one on the high y side. */
interface Posture {
  bodyLift: number;
  legSwing: Vector;
  armSwing: Vector;
  raisedArms: [boolean, boolean];
  waveOffset: number;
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

function getPosture(pose: Pose, frame: number): Posture {
  const posture: Posture = {
    bodyLift: 0,
    legSwing: [0, 0],
    armSwing: [0, 0],
    raisedArms: [false, false],
    waveOffset: 0,
  };

  if (pose === 'walk') {
    posture.bodyLift = frame % 2;

    if (frame === 0) {
      posture.legSwing = [0.12, -0.12];
      posture.armSwing = [-0.1, 0.1];
    }

    if (frame === 2) {
      posture.legSwing = [-0.12, 0.12];
      posture.armSwing = [0.1, -0.1];
    }
  }

  if (pose === 'dance') {
    posture.bodyLift = frame % 2;
    posture.raisedArms = [frame < 2, frame === 1 || frame === 2];
  }

  if (pose === 'wave') {
    posture.raisedArms = [false, true];
    posture.waveOffset = frame ? 0.08 : -0.02;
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
    if (posture.raisedArms[i]) {
      const offset = i === 1 ? posture.waveOffset : 0;
      addPart(0.42 + offset, minY, bodyBottom + 9, 0.58 + offset, maxY, bodyBottom + 12, look.shirt);
      addPart(0.42 + offset, minY, bodyBottom + 12, 0.58 + offset, maxY, bodyBottom + 21, look.skin);
    } else {
      const swing = posture.armSwing[i];
      addPart(0.42 + swing, minY, bodyBottom + 1, 0.58 + swing, maxY, bodyBottom + 7, look.skin);
      addPart(0.42 + swing, minY, bodyBottom + 7, 0.58 + swing, maxY, bodyBottom + 12, look.shirt);
    }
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
export function buildAvatar(look: Look, facing: number, pose: Pose, frame: number): AvatarParts {
  const parts: AvatarParts = { body: [], hangingLegs: [] };
  const addPart = createPartAdder(parts.body);

  const posture = getPosture(pose, frame);
  const bodyBottom = pose === 'sit' ? 4 : 13 + posture.bodyLift;
  const headBottom = bodyBottom + 13;
  const headTop = headBottom + 10;

  if (pose === 'sit') {
    addHangingLegs(createPartAdder(parts.hangingLegs), look);
    addThighs(addPart, look);
  } else {
    addStandingLegs(addPart, look, posture, bodyBottom);
  }

  // Body
  addPart(0.38, 0.28, bodyBottom, 0.62, 0.72, bodyBottom + 12, look.shirt);
  addArms(addPart, look, posture, bodyBottom);

  // Neck and head
  addPart(0.44, 0.44, bodyBottom + 12, 0.56, 0.56, headBottom, shadeColour(look.skin, -0.16));
  addPart(0.3, 0.3, headBottom, 0.7, 0.7, headTop, look.skin);
  addFace(addPart, facing, headBottom, pose === 'stand' && frame === 1);
  addHair(addPart, look, headBottom, headTop);

  return parts;
}
