import { mixColours, shadeColour } from '../drawing/colour';
import type { Sculptor } from '../drawing/solids';
import type { Point3D } from '../types';
import type { BottomsDefinition } from './definition';
import { BODY_LAYER, getContrast, TORSO_DEPTH, WHITE } from './patterns';

/** A skirt goes over leggings. */
function getLeggings(colour: string): string {
  return shadeColour(colour, -0.4);
}

function addSkirt({ startShape, addBox }: Sculptor, { x, y, z }: Point3D, colour: string, isSeated: boolean): void {
  startShape(BODY_LAYER);

  if (isSeated) {
    addBox(x - 0.14, y - 0.24, z, x + 0.36, y + 0.24, z + 5, colour, { chamfer: 0.05, bevel: 0.03 });
  } else {
    addBox(x - 0.22, y - 0.29, z - 5, x + 0.22, y + 0.29, z + 3, colour, { chamfer: 0.08, taper: 0.07 });
  }
}

function addTutu({ startShape, addCylinder }: Sculptor, { x, y, z }: Point3D, colour: string, isSeated: boolean): void {
  const bottom = isSeated ? z + 3 : z - 2;
  startShape(BODY_LAYER);
  addCylinder(x, y, 0.4, bottom, bottom + 1, mixColours(colour, WHITE, 0.35));
  addCylinder(x, y, 0.36, bottom + 1, bottom + 2, colour);
  addCylinder(x, y, 0.32, bottom + 2, bottom + 4, mixColours(colour, WHITE, 0.2), { taper: 0.1 });
}

export const BOTTOMS = {
  trousers: { name: 'Trousers' },

  shorts: {
    name: 'Shorts',
    getLegColours: (colour, skin) => ({ thigh: colour, shin: skin }),
  },

  skirt: {
    name: 'Skirt',
    getLegColours: (colour) => ({ thigh: getLeggings(colour), shin: getLeggings(colour) }),
    addSkirt,
  },

  dungarees: {
    name: 'Dungarees',

    addBib({ startShape, addBox, addMark }, { x, y, bottom, top }, colour) {
      const front = x + TORSO_DEPTH;
      const back = x - TORSO_DEPTH;
      startShape(BODY_LAYER);
      addBox(front - 0.02, y - 0.14, bottom - 1, front + 0.03, y + 0.14, bottom + 6, colour);

      for (const side of [-0.11, 0.11]) {
        addBox(front - 0.02, y + side - 0.03, bottom + 6, front + 0.02, y + side + 0.03, top, colour);
        addBox(back - 0.02, y + side - 0.03, bottom - 1, back + 0.02, y + side + 0.03, top, colour);
        addMark({ x: front + 0.03, y: y + side, z: bottom + 5 }, 1, 1, '#ffc94d');
      }
    },
  },

  patchwork: {
    name: 'Patchwork',
    searchWords: 'trousers patches',
    isUnlockable: true,

    getLegColours: (colour, _skin, leg) =>
      leg === 0 ? { thigh: getContrast(colour), shin: colour } : { thigh: colour, shin: getContrast(colour) },
  },

  tutu: {
    name: 'Tutu',
    searchWords: 'skirt ballet dance',
    isUnlockable: true,
    getLegColours: (colour) => ({ thigh: getLeggings(colour), shin: getLeggings(colour) }),
    addSkirt: addTutu,
  },
} satisfies Record<string, BottomsDefinition>;
