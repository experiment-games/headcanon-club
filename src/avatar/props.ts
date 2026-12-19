import type { Sculptor } from '../drawing/solids';
import type { Point3D } from '../types';

/** Builds something to carry, which rests on the hand. Like avatars, it looks towards +x. */
type BuildProp = (sculptor: Sculptor, hand: Point3D) => void;

const PAPER = '#fffdf6';

/** Things to carry. Their parts are one shape, because lines would hide most of something this small. */
export const PROPS = {
  coffee({ addCylinder }, { x, y, z }) {
    addCylinder(x, y, 0.1, z, z + 5, '#ee5a5a', { taper: -0.02 });
    addCylinder(x, y, 0.085, z + 5, z + 5.5, '#6b3f24');
  },

  cake({ addCylinder, addBall }, { x, y, z }) {
    addCylinder(x, y, 0.17, z, z + 1, PAPER);
    addCylinder(x, y, 0.12, z + 1, z + 4, '#8a5230');
    addCylinder(x, y, 0.12, z + 4, z + 6, '#f7c6d9', { bevel: 0.03 });
    addBall({ x, y, z: z + 7 }, { x: 0.05, y: 0.05, z: 1.5 }, '#e0433d');
  },

  book({ addBox, addMark }, { x, y, z }) {
    const cover = '#5ec8ff';
    addBox(x - 0.06, y - 0.15, z, x - 0.03, y + 0.15, z + 9, cover);
    addBox(x - 0.03, y - 0.13, z, x + 0.03, y + 0.13, z + 8, PAPER);
    addBox(x + 0.03, y - 0.15, z, x + 0.06, y + 0.15, z + 9, cover);
    addMark({ x: x + 0.06, y, z: z + 5.5 }, 3, 3, '#ffc94d');
  },

  comic({ addBox, addMark }, { x, y, z }) {
    addBox(x - 0.02, y - 0.16, z, x + 0.02, y + 0.16, z + 9, '#ffc94d');
    addMark({ x: x + 0.02, y, z: z + 6.5 }, 4, 2, '#ee5a5a');
    addMark({ x: x + 0.02, y, z: z + 3 }, 4, 3, '#4fd1b8');
  },
} satisfies Record<string, BuildProp>;

export type PropName = keyof typeof PROPS;
