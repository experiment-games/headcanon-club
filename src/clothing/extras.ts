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

  bowTie: {
    name: 'Bow tie',
    searchWords: 'party neat',

    build({ startShape, addBox, addMark }, { x, y, front, top }, colour) {
      startShape(BODY_LAYER);

      for (const side of [-1, 1]) {
        const [minY, maxY] = [y, y + side * 0.15].sort((first, second) => first - second);
        addBox(x, minY, top - 3, front + 0.04, maxY, top, colour, { chamfer: 0.02 });
      }

      addMark({ x: front + 0.04, y, z: top - 1.5 }, 1, 2, getContrast(colour));
    },
  },

  satchel: {
    name: 'Shoulder bag',
    firstColour: '#6b4a2f',
    searchWords: 'satchel messenger',

    build({ startShape, addBox, addMark }, { x, y, front, back, hipWidth, bottom, top }, colour) {
      const dark = shadeColour(colour, -0.25);
      startShape(BODY_LAYER);

      // Strap from one shoulder to the other side
      for (let i = 0; i < 4; i++) {
        const middle = y - 0.14 + i * 0.1;
        const z = top - i * 2.5;
        addBox(back - 0.015, middle - 0.06, z - 3, front + 0.015, middle + 0.06, z, dark);
      }

      startShape(BODY_LAYER);
      const side = y + hipWidth + 0.08;
      addBox(x - 0.15, side, bottom - 3, x + 0.15, side + 0.1, bottom + 4, colour, { chamfer: 0.03, bevel: 0.02 });
      addBox(x - 0.155, side, bottom + 1, x + 0.155, side + 0.11, bottom + 4, dark, { chamfer: 0.03 });
      addMark({ x, y: side + 0.11, z: bottom + 1 }, 1, 2, '#ffc94d');
    },
  },

  shoulderParrot: {
    name: 'Shoulder parrot',
    searchWords: 'pirate bird pet',
    foundAt: 'treasure',

    build({ startShape, addBall, addBox, addMark }, { x, y, shoulderWidth, top }, colour) {
      const perch = { x: x + 0.02, y: y + shoulderWidth + 0.1, z: top };
      const wing = getContrast(colour);
      startShape(BODY_LAYER);
      addBox(perch.x - 0.16, perch.y - 0.03, perch.z - 4, perch.x - 0.08, perch.y + 0.03, perch.z + 2, wing);
      addBall({ ...perch, z: perch.z + 3 }, { x: 0.1, y: 0.085, z: 4 }, colour);
      addBall({ x: perch.x - 0.02, y: perch.y + 0.05, z: perch.z + 3 }, { x: 0.085, y: 0.05, z: 3 }, wing);

      const head = { x: perch.x + 0.03, y: perch.y, z: perch.z + 8 };
      addBall(head, { x: 0.085, y: 0.08, z: 2.8 }, colour);
      addBox(head.x + 0.06, head.y - 0.025, head.z - 1.5, head.x + 0.13, head.y + 0.025, head.z + 0.5, '#ffc94d');

      for (const side of [-1, 1]) {
        const eye = { x: head.x + 0.04, y: head.y + side * 0.07, z: head.z + 0.5 };
        addMark(eye, 2, 2, WHITE);
        addMark(eye, 1, 1, '#221f3a');
      }
    },
  },

  starKeyboard: {
    name: 'Star keyboard',
    firstColour: '#e2559a',
    searchWords: 'music piano song guitar',
    foundAt: 'stand',
    pictureFacing: 3,

    build({ startShape, addBox, turnParts }, { x, y, front, back, bottom, top }, colour) {
      const middle = { x: back - 0.07, y, z: (bottom + top) / 2 + 1 };
      const { x: middleX, z } = middle;
      startShape(BODY_LAYER);

      for (let i = 0; i < 5; i++) {
        turnParts(middle, { sideways: i * 72 }, () =>
          addBox(middleX - 0.045, y - 0.17, z - 1, middleX + 0.045, y + 0.17, z + 8, colour, { taper: [0, 0.15] }),
        );
      }

      // Neck with keys, which sticks out above the shoulder
      turnParts(middle, { sideways: 38 }, () => {
        startShape(BODY_LAYER);
        addBox(middleX - 0.04, y - 0.075, z + 3, middleX + 0.04, y + 0.075, z + 14, '#2a2740');

        for (let i = 0; i < 4; i++) {
          const key = z + 4 + i * 2.4;
          addBox(middleX - 0.055, y - 0.055, key, middleX, y + 0.055, key + 1.6, WHITE);
        }
      });

      // Strap over the chest
      startShape(BODY_LAYER);
      addBox(x, y - 0.17, top - 3, front + 0.02, y - 0.1, top, '#2a2740');
      addBox(x, y - 0.1, top - 6, front + 0.02, y - 0.02, top - 3, '#2a2740');
      addBox(x, y - 0.02, bottom + 1, front + 0.02, y + 0.06, top - 6, '#2a2740');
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
