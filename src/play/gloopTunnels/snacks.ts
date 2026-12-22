import { shadeColour } from '../../drawing/colour';
import type { Sculptor } from '../../drawing/solids';
import type { Point3D } from '../../types';

// The snacks from the noodle bar that the player tosses to the blobs: a dumpling, a rice ball and a strawberry. They
// are built around their middle, so that they can fly through the air.

export const SNACKS = ['dumpling', 'riceBall', 'strawberry'] as const;

export type Snack = (typeof SNACKS)[number];

const DOUGH = '#f6e7c8';
const RICE = '#fffdf6';
const SEAWEED = '#2f4a3a';
const BERRY = '#e8413c';
const LEAF = '#5fb35a';

type BuildSnack = (sculptor: Sculptor, middle: Point3D) => void;

/** A dumpling, folded along its top. */
function buildDumpling({ startShape, addBall, addMark }: Sculptor, { x, y, z }: Point3D): void {
  startShape();
  addBall({ x, y, z: z - 1.5 }, { x: 0.14, y: 0.2, z: 4 }, DOUGH, { minZ: z - 3.5 });
  // The fold along its top, pinched in pleats
  addBall({ x, y, z: z + 2 }, { x: 0.05, y: 0.17, z: 2 }, shadeColour(DOUGH, 0.25));

  for (const side of [-0.1, -0.03, 0.04, 0.11]) {
    addMark({ x: x + 0.05, y: y + side, z: z + 2.2 }, 1, 2, shadeColour(DOUGH, -0.28));
  }

  addMark({ x: x + 0.13, y: y - 0.06, z: z - 2.5 }, 3, 1, shadeColour(DOUGH, -0.16));
}

/** A round rice ball with a strip of seaweed. */
function buildRiceBall({ startShape, addBall, addBox }: Sculptor, { x, y, z }: Point3D): void {
  startShape();
  addBall({ x, y, z }, { x: 0.13, y: 0.13, z: 3.8 }, RICE, {}, { squareness: 2.2 });
  startShape();
  addBox(x - 0.135, y - 0.06, z - 3.8, x + 0.135, y + 0.06, z - 0.5, SEAWEED);
}

/** A strawberry with its leaves on top. */
function buildStrawberry({ startShape, addBall, addBox, addMark }: Sculptor, { x, y, z }: Point3D): void {
  startShape();
  addBall({ x, y, z: z - 0.5 }, { x: 0.12, y: 0.12, z: 3.5 }, BERRY, {}, { squareness: 2, jaw: 1.4 });
  addMark({ x: x + 0.11, y: y - 0.03, z }, 1, 1, '#ffe27a');
  addMark({ x: x + 0.11, y: y + 0.04, z: z - 1.5 }, 1, 1, '#ffe27a');
  startShape();
  addBox(x - 0.08, y - 0.08, z + 2.5, x + 0.08, y + 0.08, z + 3.5, LEAF);
}

const BUILDERS: Record<Snack, BuildSnack> = {
  dumpling: buildDumpling,
  riceBall: buildRiceBall,
  strawberry: buildStrawberry,
};

export function buildSnack(sculptor: Sculptor, snack: Snack, middle: Point3D): void {
  BUILDERS[snack](sculptor, middle);
}
