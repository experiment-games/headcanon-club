import { mixColours, shadeColour } from '../drawing/colour';
import type { FloorLimits, Sculptor } from '../drawing/solids';
import type { Look, Point3D } from '../types';
import { HEAD_FORM, HEAD_RADII } from './head';
import { HAIR_STYLES } from './looks';

const WOOL = '#f6efe2';

/** Heights are a part of the size of the head: 0 in its middle, 1 at its top and -1 at its chin. */
type GetHairLimits = (height: number) => FloorLimits | null;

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

/**
 * Adds hair that lies on the head like a cap. The limits are from the middle of the head, and say how
 * far it comes down at the front, sides and back.
 */
function addHairCap(
  { addBall }: Sculptor,
  head: Point3D,
  colour: string,
  thickness: number,
  getLimits: GetHairLimits,
): void {
  const radii: Point3D = {
    x: HEAD_RADII.x + thickness,
    y: HEAD_RADII.y + thickness,
    z: HEAD_RADII.z + thickness * 18,
  };

  const getLimitsAt = (z: number): FloorLimits | null => {
    const limits = getLimits((z - head.z) / HEAD_RADII.z);

    return (
      limits && {
        maxX: limits.maxX === undefined ? undefined : head.x + limits.maxX,
        minY: limits.minY === undefined ? undefined : head.y + limits.minY,
        maxY: limits.maxY === undefined ? undefined : head.y + limits.maxY,
      }
    );
  };

  addBall({ ...head, x: head.x - 0.015 }, radii, colour, { getLimits: getLimitsAt }, HEAD_FORM);
}

function addShortHair(sculptor: Sculptor, head: Point3D, colour: string, napeHeight = -0.67): void {
  addHairCap(sculptor, head, colour, 0.05, (height) => {
    if (height >= 0.47) {
      return {};
    }

    if (height >= -0.13) {
      return { maxX: 0.05 };
    }

    return height >= napeHeight ? { maxX: -0.1 } : null;
  });

  // A fringe that is swept to one side
  addHairCap(sculptor, head, colour, 0.05, (height) => (height >= 0.2 && height < 0.47 ? { minY: -0.06 } : null));
  addHairCap(sculptor, head, colour, 0.05, (height) => (height >= 0.33 && height < 0.47 ? { maxY: -0.06 } : null));
}

function addLongHair(sculptor: Sculptor, head: Point3D, colour: string): void {
  const middle: Point3D = { x: head.x - 0.08, y: head.y, z: head.z - 5 };
  const radii: Point3D = { x: 0.2, y: 0.3, z: 10 };
  addShortHair(sculptor, head, colour, -1.07);
  sculptor.addBall(middle, radii, colour, { maxZ: head.z + 2, getLimits: () => ({ maxX: head.x - 0.03 }) });
}

function addMohawk(sculptor: Sculptor, head: Point3D, look: Look): void {
  const stubble = mixColours(look.skin, look.hair, 0.28);

  addHairCap(sculptor, head, stubble, 0.02, (height) => {
    if (height >= 0.47) {
      return {};
    }

    return height >= -0.4 ? { maxX: -0.08 } : null;
  });

  const crest: Point3D = { x: 0.275, y: 0.06, z: HEAD_RADII.z + 3 };
  sculptor.addBall({ x: head.x - 0.01, y: head.y, z: head.z + 2 }, crest, look.hair, { minZ: head.z });
}

function addBeanie(sculptor: Sculptor, head: Point3D, colour: string): void {
  const brim = shadeColour(colour, -0.22);
  const bobble: Point3D = { x: head.x - 0.02, y: head.y, z: head.z + HEAD_RADII.z + 2 };
  addHairCap(sculptor, head, colour, 0.055, (height) => (height >= 0.2 ? {} : null));
  addHairCap(sculptor, head, brim, 0.07, (height) => (height >= 0.2 && height < 0.5 ? {} : null));
  sculptor.addBall(bobble, { x: 0.1, y: 0.1, z: 2.4 }, WOOL);
}

function addCurls(sculptor: Sculptor, head: Point3D, colour: string): void {
  addHairCap(sculptor, head, colour, 0.07, (height) => {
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

export function addHair(sculptor: Sculptor, look: Look, head: Point3D): void {
  switch (HAIR_STYLES[look.style]) {
    case 'Long':
      addLongHair(sculptor, head, look.hair);
      break;

    case 'Mohawk':
      addMohawk(sculptor, head, look);
      break;

    case 'Beanie':
      addBeanie(sculptor, head, look.hair);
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

    default:
      addShortHair(sculptor, head, look.hair);
  }
}
