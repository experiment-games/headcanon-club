import { mixColours, shadeColour } from '../drawing/colour';
import type { ExtraDefinition } from './definition';
import { BODY_LAYER, getContrast, TORSO_DEPTH, WHITE } from './patterns';

export const EXTRAS = {
  scarf: {
    name: 'Scarf',

    build({ startShape, addBox, addCylinder }, { x, y, top }, colour) {
      const front = x + TORSO_DEPTH;
      startShape(BODY_LAYER);
      addCylinder(x, y, 0.24, top - 2, top + 1, colour);
      addBox(front, y + 0.04, top - 7, front + 0.05, y + 0.14, top - 1, colour);
      addBox(front, y + 0.04, top - 8, front + 0.05, y + 0.14, top - 7, getContrast(colour));
    },
  },

  backpack: {
    name: 'Backpack',
    pictureFacing: 4,

    build({ startShape, addBox }, { x, y, bottom, top }, colour) {
      const front = x + TORSO_DEPTH;
      const back = x - TORSO_DEPTH;
      const dark = shadeColour(colour, -0.25);
      startShape(BODY_LAYER);
      addBox(back - 0.19, y - 0.18, bottom, back, y + 0.18, top, colour, { chamfer: 0.05, bevel: 0.04 });
      addBox(back - 0.24, y - 0.12, bottom + 1, back - 0.19, y + 0.12, bottom + 5, dark, { bevel: 0.02 });
      startShape(BODY_LAYER);

      for (const side of [-0.13, 0.13]) {
        addBox(front - 0.02, y + side - 0.03, bottom + 2, front + 0.02, y + side + 0.03, top, dark);
      }
    },
  },

  cape: {
    name: 'Cape',
    searchWords: 'cloak',
    isUnlockable: true,
    pictureFacing: 4,

    build({ startShape, addBox, addCylinder }, { x, y, top, hangingBottom }, colour) {
      const back = x - TORSO_DEPTH;
      startShape(BODY_LAYER);
      addBox(back - 0.14, y - 0.3, hangingBottom, back, y + 0.3, top, colour, { chamfer: 0.03, taper: [0.04, 0.08] });
      addCylinder(x, y, 0.23, top - 1, top + 1, getContrast(colour));
    },
  },

  butterflyWings: {
    name: 'Butterfly wings',
    firstColour: '#7b6cf6',
    searchWords: 'fairy insect',
    isUnlockable: true,
    pictureFacing: 4,

    build({ startShape, addBall }, { x, y, bottom, top }, colour) {
      const wingX = x - TORSO_DEPTH - 0.07;
      const light = mixColours(colour, WHITE, 0.6);

      for (const side of [-1, 1]) {
        startShape(BODY_LAYER);
        addBall({ x: wingX, y: y + side * 0.3, z: top - 1 }, { x: 0.045, y: 0.24, z: 6 }, colour);
        addBall({ x: wingX, y: y + side * 0.33, z: top }, { x: 0.06, y: 0.12, z: 3 }, light);
        addBall({ x: wingX, y: y + side * 0.22, z: bottom + 1 }, { x: 0.045, y: 0.17, z: 4 }, light);
      }
    },
  },
} satisfies Record<string, ExtraDefinition>;
