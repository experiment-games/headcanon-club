import { getWornDefinition } from '../clothing/wardrobe';
import { mixColours } from '../drawing/colour';
import { getBallWidth, type Sculptor } from '../drawing/solids';
import type { Look, Point3D, Vector } from '../types';
import { HEAD_FORM, HEAD_RADII } from './head';

/** An eye on the screen. Positions are in pixels from the middle of the face, at the height of the eyes. */
interface Eye {
  left: number;
  top: number;
  width: number;
  /** The column of the pupil inside the eye. */
  pupil: number;
}

interface FaceLayout {
  /** How far the face is moved to the side, in pixels. */
  shift: number;
  eyes: Eye[];
}

const PUPIL = '#221f3a';
const EYE_WHITE = '#fffdf6';
const BLUSH = '#ff6f7d';
const MOUTH = '#7a2f3a';

const MOUTH_WIDTH = 2;
const EYE_HEIGHT = 2;

// How high things are on the face, as a part of the size of the head from its middle.
const EYE_LEVEL = -0.18;
const CHEEK_LEVEL = -0.52;
const MOUTH_LEVEL = -0.6;

/**
 * The face for each facing that shows both eyes. The eyes are drawn in whole pixels from the mouth, right next to
 * either end of it, because they would be uneven if they followed the shape of the head.
 */
const FACE_LAYOUTS: Record<number, FaceLayout> = {
  0: {
    shift: -1,
    eyes: [
      { left: -4, top: 0, width: 3, pupil: 1 },
      { left: 1, top: -1, width: 2, pupil: 0 },
    ],
  },
  1: {
    shift: 0,
    eyes: [
      { left: -4, top: -1, width: 3, pupil: 1 },
      { left: 1, top: -1, width: 3, pupil: 1 },
    ],
  },
  2: {
    shift: 1,
    eyes: [
      { left: -3, top: -1, width: 2, pupil: 1 },
      { left: 1, top: 0, width: 3, pupil: 1 },
    ],
  },
};

/** A point on the surface of the head. The side and the height are parts of the size of the head from its middle. */
function getFacePoint(head: Point3D, side: number, height: number): Point3D {
  const { squareness } = HEAD_FORM;
  const width = getBallWidth(HEAD_FORM, height);
  const forward = Math.max(0, 1 - Math.abs(side) ** squareness) ** (1 / squareness);

  return {
    x: head.x + forward * width * HEAD_RADII.x,
    y: head.y + side * width * HEAD_RADII.y,
    z: head.z + height * HEAD_RADII.z,
  };
}

/** What is in front of or around an eye. */
interface EyeWear {
  frame?: string;
  lens?: string;
  patch?: string;
}

function addEye(
  { addMark }: Sculptor,
  point: Point3D,
  { left, top, width, pupil }: Eye,
  isBlinking: boolean,
  { frame, lens, patch }: EyeWear,
): void {
  // A patch is wider on the outside only, so that the nose stays visible between two of them.
  if (patch) {
    const patchLeft = left < 0 ? left - 1 : left;
    addMark(point, width + 1, EYE_HEIGHT + 1, patch, [patchLeft, top - 1]);
    addMark(point, width - 1, 1, patch, [patchLeft + 1, top + EYE_HEIGHT]);

    return;
  }

  if (frame) {
    addMark(point, width + 2, EYE_HEIGHT + 2, frame, [left - 1, top - 1]);
  }

  if (lens) {
    addMark(point, width, EYE_HEIGHT, lens, [left, top]);

    return;
  }

  if (isBlinking) {
    addMark(point, width, 1, PUPIL, [left, top + 1]);

    return;
  }

  addMark(point, width, EYE_HEIGHT, EYE_WHITE, [left, top]);
  addMark(point, 1, 1, PUPIL, [left + pupil, top + 1]);
}

/** In profile, one eye on the side of the head is all there is to see. */
function addProfileEye(sculptor: Sculptor, head: Point3D, facing: number, isBlinking: boolean, eyeWear: EyeWear): void {
  const isLookingLeft = facing === 3;
  const point = getFacePoint(head, isLookingLeft ? -0.94 : 0.94, EYE_LEVEL);
  addEye(sculptor, point, { left: -1, top: -1, width: 2, pupil: isLookingLeft ? 0 : 1 }, isBlinking, eyeWear);
}

/** Paints a face on the shape that was started last, which has to be the head. */
export function addFace(sculptor: Sculptor, look: Look, head: Point3D, facing: number, isBlinking: boolean): void {
  const blush = mixColours(look.skin, BLUSH, 0.24);
  const layout = FACE_LAYOUTS[facing];
  const { face } = look.clothes;
  const faceWear = getWornDefinition(look.clothes, 'face');
  const getEyeWear = (eye: number): EyeWear => ({
    frame: faceWear?.hasFrames ? face?.colour : undefined,
    lens: faceWear?.lenses?.[eye],
    patch: faceWear?.patches?.[eye] ? face?.colour : undefined,
  });

  for (const side of [-0.6, 0.6]) {
    sculptor.addMark(getFacePoint(head, side, CHEEK_LEVEL), 2, 1, blush);
  }

  if (facing === 3 || facing === 7) {
    addProfileEye(sculptor, head, facing, isBlinking, getEyeWear(facing === 3 ? 1 : 0));
  }

  if (layout) {
    const { shift, eyes } = layout;
    const mouthOffset: Vector = [shift - MOUTH_WIDTH / 2, 0];
    sculptor.addMark(
      getFacePoint(head, 0, MOUTH_LEVEL),
      MOUTH_WIDTH,
      1,
      mixColours(look.skin, MOUTH, 0.5),
      mouthOffset,
    );

    eyes.forEach((eye, i) => {
      const shiftedEye = { ...eye, left: eye.left + shift };
      addEye(sculptor, getFacePoint(head, 0, EYE_LEVEL), shiftedEye, isBlinking, getEyeWear(i));
    });
  }

  if (face) {
    faceWear?.build?.(sculptor, head, face.colour, Boolean(look.clothes.hat));
  }
}
