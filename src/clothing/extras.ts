import { mixColours, shadeColour } from '../drawing/colour';
import type { ExtraDefinition } from './definition';
import { BODY_LAYER, getContrast, WHITE } from './patterns';

export const EXTRAS = {
  scarf: {
    name: 'Scarf',

    build({ startShape, addBox, addCylinder }, { x, y, front, top }, colour) {
      startShape(BODY_LAYER);
      addCylinder(x, y, 0.24, top - 2, top + 1, colour);
      addBox(x, y + 0.04, top - 7, front + 0.05, y + 0.14, top - 1, colour);
      addBox(x, y + 0.04, top - 8, front + 0.05, y + 0.14, top - 7, getContrast(colour));
    },
  },

  backpack: {
    name: 'Backpack',
    pictureFacing: 4,

    build({ startShape, addBox }, { x, y, front, back, bottom, top }, colour) {
      const dark = shadeColour(colour, -0.25);
      startShape(BODY_LAYER);
      addBox(back - 0.19, y - 0.18, bottom, x, y + 0.18, top, colour, { chamfer: 0.05, bevel: 0.04 });
      addBox(back - 0.24, y - 0.12, bottom + 1, back - 0.19, y + 0.12, bottom + 5, dark, { bevel: 0.02 });
      startShape(BODY_LAYER);

      for (const side of [-0.13, 0.13]) {
        addBox(x, y + side - 0.03, bottom + 2, front + 0.02, y + side + 0.03, top, dark);
      }
    },
  },

  cape: {
    name: 'Cape',
    searchWords: 'cloak',
    isUnlockable: true,
    pictureFacing: 4,

    build({ startShape, addBox, addCylinder }, { x, y, back, shoulderWidth, hipWidth, top, hangingBottom }, colour) {
      const bottomWidth = Math.max(shoulderWidth, hipWidth) + 0.07;
      startShape(BODY_LAYER);
      addBox(back - 0.14, y - bottomWidth, hangingBottom, back, y + bottomWidth, top, colour, {
        chamfer: 0.03,
        taper: [0.04, bottomWidth - shoulderWidth + 0.01],
      });
      addCylinder(x, y, 0.23, top - 1, top + 1, getContrast(colour));
    },
  },

  butterflyWings: {
    name: 'Butterfly wings',
    firstColour: '#7b6cf6',
    searchWords: 'fairy insect',
    isUnlockable: true,
    pictureFacing: 4,

    build({ startShape, addBall }, { y, back, bottom, top }, colour) {
      const wingX = back - 0.07;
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
