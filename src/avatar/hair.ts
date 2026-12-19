import { mixColours } from '../drawing/colour';
import type { BallForm, Sculptor } from '../drawing/solids';
import type { Look, Point3D } from '../types';
import { HEAD_RADII } from './head';
import { addHeadCap } from './headCap';
import { HAIR_STYLES } from './looks';

/** Small balls of hair all around the head: how far they are from its middle, as parts of its size. */
const CURLS: Point3D[] = [
  { x: 0.73, y: -0.44, z: 0.67 },
  { x: 0.73, y: 0.44, z: 0.67 },
  { x: 0.33, y: 0, z: 1.13 },
  { x: 0.07, y: -0.88, z: 0.53 },
  { x: 0.07, y: 0.88, z: 0.53 },
  { x: -0.2, y: -0.5, z: 1.07 },
  { x: -0.2, y: 0.5, z: 1.07 },
  { x: -0.67, y: 0, z: 1.07 },
  { x: -0.8, y: -0.75, z: 0.4 },
  { x: -0.8, y: 0.75, z: 0.4 },
  { x: -1, y: 0, z: 0.27 },
  { x: -0.4, y: -1.03, z: 0 },
  { x: -0.4, y: 1.03, z: 0 },
  { x: -0.93, y: -0.5, z: -0.4 },
  { x: -0.93, y: 0.5, z: -0.4 },
];

/** How far hair comes down on the forehead, as a part of the size of the head. */
const HAIRLINE = 0.47;

/** Keeps the crest of a mohawk equally wide up to its front and back. */
const CREST_FORM: BallForm = { squareness: 3 };

function addShortHair(sculptor: Sculptor, head: Point3D, colour: string, napeHeight = -0.67): void {
  addHeadCap(sculptor, head, colour, 0.05, (height) => {
    if (height >= HAIRLINE) {
      return {};
    }

    if (height >= -0.13) {
      return { maxX: 0.05 };
    }

    return height >= napeHeight ? { maxX: -0.1 } : null;
  });

  // A fringe that is swept to one side
  addHeadCap(sculptor, head, colour, 0.05, (height) => (height >= 0.2 && height < HAIRLINE ? { minY: -0.06 } : null));
  addHeadCap(sculptor, head, colour, 0.05, (height) => (height >= 0.33 && height < HAIRLINE ? { maxY: -0.06 } : null));
}

function addLongHair(sculptor: Sculptor, head: Point3D, colour: string): void {
  const middle: Point3D = { x: head.x - 0.08, y: head.y, z: head.z - 5 };
  const radii: Point3D = { x: 0.2, y: 0.3, z: 10 };
  addShortHair(sculptor, head, colour, -1.07);
  sculptor.addBall(middle, radii, colour, { maxZ: head.z + 2, getLimits: () => ({ maxX: head.x - 0.03 }) });
}

/** Adds hair that is so short that it has the shape of the head. */
function addCroppedHair(sculptor: Sculptor, head: Point3D, colour: string): void {
  addHeadCap(sculptor, head, colour, 0.02, (height) => {
    if (height >= HAIRLINE) {
      return {};
    }

    return height >= -0.4 ? { maxX: -0.08 } : null;
  });
}

/** Adds hair that is shaved off, of which only a shadow is left on the skin. */
function addStubble(sculptor: Sculptor, head: Point3D, { skin, hair }: Look): void {
  addCroppedHair(sculptor, head, mixColours(skin, hair, 0.28));
}

function addMohawk(sculptor: Sculptor, head: Point3D, look: Look): void {
  addStubble(sculptor, head, look);

  // The crest is longer than the head, so below the hairline it would hang in front of the face.
  const hairlineZ = head.z + HAIRLINE * HEAD_RADII.z;
  const getLimits = (z: number) => (z >= hairlineZ ? {} : { maxX: head.x });
  const middle: Point3D = { x: head.x - 0.02, y: head.y, z: head.z + 2 };
  const radii: Point3D = { x: 0.285, y: 0.06, z: HEAD_RADII.z + 3 };
  sculptor.addBall(middle, radii, look.hair, { minZ: Math.round(head.z), getLimits }, CREST_FORM);
}

function addCurls(sculptor: Sculptor, head: Point3D, colour: string): void {
  addHeadCap(sculptor, head, colour, 0.07, (height) => {
    if (height >= 0.4) {
      return {};
    }

    return height >= -0.53 ? { maxX: 0 } : null;
  });

  for (const { x, y, z } of CURLS) {
    const middle: Point3D = {
      x: head.x + x * HEAD_RADII.x,
      y: head.y + y * HEAD_RADII.y,
      z: head.z + z * HEAD_RADII.z,
    };
    sculptor.addBall(middle, { x: 0.13, y: 0.13, z: 3.2 }, colour);
  }
}

/** Leaves out everything above a height, for hair under a hat. */
function cutOffAbove(sculptor: Sculptor, limit: number): Sculptor {
  return {
    ...sculptor,
    addBall: (centre, radii, colour, cut, form) =>
      sculptor.addBall(centre, radii, colour, { ...cut, maxZ: Math.min(limit, cut?.maxZ ?? Infinity) }, form),
  };
}

/** Adds hair. The limit is how high it can go, as a part of the size of the head. */
export function addHair(uncutSculptor: Sculptor, look: Look, head: Point3D, limit = Infinity): void {
  const sculptor = cutOffAbove(uncutSculptor, Math.round(head.z + limit * HEAD_RADII.z));

  switch (HAIR_STYLES[look.style]) {
    case 'Long':
      addLongHair(sculptor, head, look.hair);
      break;

    case 'Mohawk':
      addMohawk(sculptor, head, look);
      break;

    case 'Bun':
      addShortHair(sculptor, head, look.hair);
      sculptor.addBall(
        { x: head.x - 0.115, y: head.y, z: head.z + HEAD_RADII.z + 1.5 },
        { x: 0.15, y: 0.15, z: 3.6 },
        look.hair,
      );
      break;

    case 'Curls':
      addCurls(sculptor, head, look.hair);
      break;

    case 'Buzzcut':
      addCroppedHair(sculptor, head, mixColours(look.skin, look.hair, 0.8));
      break;

    case 'Shaven':
      addStubble(sculptor, head, look);
      break;

    case 'Bald':
      break;

    default:
      addShortHair(sculptor, head, look.hair);
  }
}
