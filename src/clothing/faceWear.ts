import { HEAD_RADII } from '../avatar/head';
import type { FaceWearDefinition } from './definition';
import { BODY_LAYER } from './patterns';

const DARK_GLASS = '#221f3a';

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
