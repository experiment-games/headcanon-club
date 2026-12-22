import type { BallForm } from '../drawing/solids';
import type { Point3D } from '../types';
import type { ShapeBuilder } from './definition';

/** The colours of the jelly that the blobs of the storm drains are made of. */
export const JELLY = {
  green: '#6fe8b0',
  pink: '#ff8cc6',
};

/** How much a lump of jelly hides of what is behind its middle, and how much the thin jelly at its foot does. */
export const JELLY_OPACITY = 0.68;
export const PUDDLE_OPACITY = 0.55;

/** The round top of a lump, which is cut off at its foot where it is still nearly as wide as halfway. */
const DOME: BallForm = { squareness: 2.3 };

/** How much of the height of a lump its dome reaches up from its middle. The rest of it is below its foot. */
const DOME_SHARE = 0.78;

const INK = '#2a2740';
const WHITE = '#fffdf6';
const BLUSH = '#ff8fb8';

/** A lump of jelly: where the middle of its foot is, how wide it is there in tiles, and how high in pixels. */
export interface Lump {
  foot: Point3D;
  radius: number;
  height: number;
  colour: string;
}

/** A lump of see-through jelly with a round top, like a blob of the storm drains. */
export function addLump({ addJelly }: ShapeBuilder, { foot, radius, height, colour }: Lump): void {
  const reach = height * DOME_SHARE;
  const middle = { ...foot, z: foot.z + height - reach };
  addJelly(middle, { x: radius, y: radius, z: reach }, colour, JELLY_OPACITY, { minZ: foot.z }, DOME);
}

/** A curl on top of a lump, which leans to its side by a share of its radius. */
export function addCurl({ addJelly }: ShapeBuilder, { foot, radius, height, colour }: Lump, lean: number): void {
  const curl = { x: foot.x - radius * 0.06, y: foot.y + lean * radius, z: foot.z + height * 0.98 };
  addJelly(curl, { x: radius * 0.3, y: radius * 0.3, z: height * 0.2 }, colour, JELLY_OPACITY);
}

/** A point on the front of a lump, at a share of its height and to the side by a share of its width there. */
function getFacePoint({ foot, radius, height }: Lump, up: number, side: number): Point3D {
  const reach = height * DOME_SHARE;
  const fromMiddle = (up * height - (height - reach)) / reach;
  const halfWidth = radius * Math.max(0, 1 - Math.abs(fromMiddle) ** DOME.squareness) ** (1 / DOME.squareness);

  return {
    x: foot.x + halfWidth * Math.sqrt(Math.max(0, 1 - side * side)) * 0.94,
    y: foot.y + side * halfWidth,
    z: foot.z + up * height,
  };
}

/**
 * The face of a lump that looks towards +x, painted on the lump itself. Awake it is glad, and asleep it has its eyes
 * closed. Both have rosy cheeks.
 */
export function addLumpFace({ addMark }: ShapeBuilder, lump: Lump, isAwake: boolean): void {
  for (const side of [-0.36, 0.36]) {
    const eye = getFacePoint(lump, 0.56, side);

    if (isAwake) {
      // A dark eye with a glint in it
      addMark(eye, 2, 3, INK);
      addMark(eye, 1, 1, WHITE, [-1, -1]);
    } else {
      addMark(eye, 3, 1, INK);
    }
  }

  const mouth = getFacePoint(lump, 0.3, 0);

  if (isAwake) {
    addMark(mouth, 3, 1, INK);
    addMark(mouth, 1, 1, INK, [-2, -1]);
    addMark(mouth, 1, 1, INK, [2, -1]);
  } else {
    addMark(mouth, 2, 1, INK);
  }

  for (const side of [-0.7, 0.7]) {
    addMark(getFacePoint(lump, 0.36, side), 2, 1, BLUSH);
  }
}
