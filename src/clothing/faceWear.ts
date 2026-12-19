import { HEAD_RADII } from '../avatar/head';
import { addHeadCap } from '../avatar/headCap';
import type { Sculptor } from '../drawing/solids';
import type { Point3D } from '../types';
import type { FaceWearDefinition } from './definition';
import { BODY_LAYER } from './patterns';

const DARK_GLASS = '#221f3a';

/** Where the strap of an eye patch goes around the head, as a part of its size. */
const STRAP = { bottom: 0, top: 0.16 };

function addStrap(sculptor: Sculptor, head: Point3D, colour: string): void {
  addHeadCap(sculptor, head, colour, 0.012, (height) => (height >= STRAP.bottom && height < STRAP.top ? {} : null));
}

export const FACE_WEAR = {
  glasses: { name: 'Glasses', firstColour: '#2a2740', hasFrames: true },

  sunglasses: { name: 'Sunglasses', firstColour: '#2a2740', hasFrames: true, lenses: [DARK_GLASS, DARK_GLASS] },

  cinemaGlasses: {
    name: '3D glasses',
    firstColour: '#f6efe2',
    searchWords: 'film movie cinema',
    isUnlockable: true,
    hasFrames: true,
    lenses: ['#ee5a5a', '#3fa7e0'],
  },

  eyePatch: {
    name: 'Eye patch',
    firstColour: '#2a2740',
    searchWords: 'pirate',
    foundAt: 'treasure',
    patches: [false, true],
    build: addStrap,
  },

  twoEyePatches: {
    name: 'Two eye patches',
    firstColour: '#2a2740',
    searchWords: 'pirate double funny',
    foundAt: 'treasure',
    patches: [true, true],
    build: addStrap,
  },

  clownNose: {
    name: 'Clown nose',
    searchWords: 'red circus funny',
    isUnlockable: true,

    build({ startShape, addBall }, head, colour) {
      startShape(BODY_LAYER);
      addBall({ x: head.x + HEAD_RADII.x + 0.03, y: head.y, z: head.z - 2.5 }, { x: 0.065, y: 0.065, z: 1.3 }, colour);
    },
  },
} satisfies Record<string, FaceWearDefinition>;
