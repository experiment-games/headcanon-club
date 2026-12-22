import { mixColours, shadeColour } from '../drawing/colour';
import type { ExtraDefinition } from './definition';
import { BODY_LAYER, getContrast, WHITE } from './patterns';

/** The feathers of a mechanical wing, from the one along the back to the one that sticks out: degrees and pixels. */
const WING_FEATHERS = [
  { angle: 7, length: 19 },
  { angle: 18, length: 19 },
  { angle: 29, length: 17 },
  { angle: 40, length: 14 },
  { angle: 51, length: 10 },
];

/** How much the jelly of a blob on a back hides of what is behind it. */
const BLOB_OPACITY = 0.8;

export const EXTRAS = {
  scarf: {
    build({ startShape, addBox, addCylinder }, { x, y, front, top }, colour) {
      startShape(BODY_LAYER);
      addCylinder(x, y, 0.24, top - 2, top + 1, colour);
      addBox(x, y + 0.04, top - 7, front + 0.05, y + 0.14, top - 1, colour);
      addBox(x, y + 0.04, top - 8, front + 0.05, y + 0.14, top - 7, getContrast(colour));
    },
  },

  backpack: {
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
    firstColour: '#6b4a2f',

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
    firstColour: '#e2559a',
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

  toolBelt: {
    firstColour: '#6b4a2f',
    foundAt: 'activity',
    collectedWith: 'repairShop',
    pictureFacing: 1,

    build({ startShape, addBox, addMark }, { x, y, front, back, hipWidth, bottom }, colour) {
      const dark = shadeColour(colour, -0.28);
      const side = hipWidth + 0.02;
      startShape(BODY_LAYER);
      addBox(back - 0.02, y - side, bottom, front + 0.02, y + side, bottom + 3, colour, { chamfer: 0.04 });
      addMark({ x: front + 0.02, y, z: bottom + 1.5 }, 3, 2, '#ffc94d');

      // A pouch on one hip, with a wrench that sticks out
      startShape(BODY_LAYER);
      addBox(x - 0.04, y + side - 0.02, bottom - 4, x + 0.14, y + side + 0.1, bottom + 2, dark, { chamfer: 0.02 });
      addBox(x - 0.01, y + side + 0.01, bottom + 2, x + 0.04, y + side + 0.06, bottom + 5, '#c9cfe0');
      addBox(x - 0.04, y + side + 0.01, bottom + 5, x + 0.07, y + side + 0.06, bottom + 7, '#c9cfe0');

      // A hammer on the other one
      startShape(BODY_LAYER);
      addBox(x, y - side - 0.07, bottom - 6, x + 0.05, y - side - 0.02, bottom + 2, '#c98a4f');
      addBox(x - 0.06, y - side - 0.09, bottom + 2, x + 0.11, y - side, bottom + 5, '#ee5a5a');
    },
  },

  mechanicalWings: {
    firstColour: '#ffc94d',
    foundAt: 'activity',
    collectedWith: 'oddMachine',
    pictureFacing: 4,

    build({ startShape, addBox, addBall, addCylinder, turnParts }, { x, y, front, back, bottom, top }, colour) {
      const hub = { x: back - 0.03, y, z: top - 4 };
      const dark = shadeColour(colour, -0.35);
      const light = mixColours(colour, WHITE, 0.45);

      for (const side of [-1, 1]) {
        // Each wing hangs folded from a joint above the shoulder, and sweeps back
        const joint = { x: hub.x - 0.05, y: y + side * 0.17, z: top + 4 };

        turnParts(joint, { twist: side * 14 }, () => {
          startShape(BODY_LAYER);

          for (const [i, { angle, length }] of WING_FEATHERS.entries()) {
            const [inner, outer] = [joint.y - 0.085, joint.y + 0.085];
            turnParts(joint, { sideways: side * angle }, () =>
              addBox(joint.x - 0.03, inner, joint.z - length, joint.x + 0.03, outer, joint.z, i % 2 ? light : colour, {
                taper: [0, -0.05],
              }),
            );
          }

          // The arm that the feathers hang from
          startShape(BODY_LAYER);
          turnParts(joint, { sideways: side * 60 }, () =>
            addBox(joint.x - 0.05, joint.y - 0.04, joint.z - 11, joint.x + 0.05, joint.y + 0.04, joint.z + 1, dark),
          );
          addBall(joint, { x: 0.07, y: 0.07, z: 1.8 }, light);
        });

        startShape(BODY_LAYER);
        addBox(hub.x - 0.04, Math.min(y, joint.y), hub.z, hub.x, Math.max(y, joint.y), hub.z + 2, dark);
        addBox(hub.x - 0.04, joint.y - 0.03, hub.z, hub.x, joint.y + 0.03, joint.z, dark);
      }

      // A cog in the middle turns them
      startShape(BODY_LAYER);

      for (let i = 0; i < 3; i++) {
        turnParts(hub, { sideways: i * 60 }, () =>
          addBox(hub.x - 0.07, hub.y - 0.045, hub.z - 3.4, hub.x - 0.02, hub.y + 0.045, hub.z + 3.4, light),
        );
      }

      turnParts(hub, { forward: 90 }, () => {
        addCylinder(hub.x, hub.y, 0.12, hub.z + 0.4, hub.z + 1.6, light);
        startShape(BODY_LAYER);
        addCylinder(hub.x, hub.y, 0.055, hub.z + 1.6, hub.z + 2.2, dark);
      });

      startShape(BODY_LAYER);

      for (const side of [-0.13, 0.13]) {
        addBox(x, y + side - 0.025, bottom + 3, front + 0.02, y + side + 0.025, top, '#6b4a2f');
      }
    },
  },

  windUpKey: {
    firstColour: '#ffc94d',
    foundAt: 'activity',
    collectedWith: 'scrapyardRun',
    pictureFacing: 4,

    build(
      { startShape, addBox, addBall, addCylinder, addMark, turnParts },
      { x, y, front, back, bottom, top },
      colour,
    ) {
      const hub = { x: back - 0.03, y, z: (bottom + top) / 2 + 1.5 };
      const grip = hub.x - 0.2;
      const dark = shadeColour(colour, -0.35);

      // The plate that the key goes into
      startShape(BODY_LAYER);
      addBox(back - 0.03, y - 0.12, hub.z - 3.5, x, y + 0.12, hub.z + 3.5, '#8d96b3', { chamfer: 0.04 });

      turnParts(hub, { forward: 90 }, () => {
        startShape(BODY_LAYER);
        addCylinder(hub.x, hub.y, 0.05, hub.z, hub.z + 4.2, '#4b4866');
      });

      // Its two wings stand at an angle, as if it was let go a moment ago
      turnParts({ ...hub, x: grip }, { sideways: 24 }, () => {
        startShape(BODY_LAYER);

        for (const side of [-1, 1]) {
          const wing = { x: grip, y: y + side * 0.15, z: hub.z };
          addBall(wing, { x: 0.04, y: 0.13, z: 4.6 }, colour, {}, { squareness: 2.4 });
          addMark({ ...wing, x: grip - 0.04 }, 3, 4, dark);
        }

        addBox(grip - 0.04, y - 0.05, hub.z - 2, grip + 0.04, y + 0.05, hub.z + 2, colour);
      });

      startShape(BODY_LAYER);

      for (const side of [-0.13, 0.13]) {
        addBox(x, y + side - 0.025, bottom + 2, front + 0.02, y + side + 0.025, top, '#6b4a2f');
      }
    },
  },

  blobBackpack: {
    firstColour: '#6cc873',
    foundAt: 'activity',
    collectedWith: 'gloopTunnels',
    pictureFacing: 4,

    build({ startShape, addBox, addJelly, addMark }, { x, y, front, back, bottom, top }, colour) {
      const jelly = mixColours(colour, WHITE, 0.3);
      const dark = shadeColour(colour, -0.3);
      const middle = { x: back - 0.17, y, z: bottom + 3 };
      const radii = { x: 0.19, y: 0.21, z: top - bottom - 1 };
      const face = middle.x - radii.x * 0.9;

      // A blob of jelly that rides along, and looks at whoever walks behind
      startShape(BODY_LAYER);
      addJelly(middle, radii, jelly, BLOB_OPACITY, { minZ: bottom - 1 }, { squareness: 2.3 });
      addJelly({ x: middle.x, y: y + 0.05, z: top + 2.5 }, { x: 0.07, y: 0.08, z: 2.4 }, jelly, BLOB_OPACITY);

      for (const side of [-1, 1]) {
        addMark({ x: face, y: y + side * 0.08, z: middle.z + 3 }, 1, 2, '#2a2740');
        addMark({ x: face + 0.03, y: y + side * 0.15, z: middle.z + 1 }, 1, 1, '#ff8fb8');
      }

      addMark({ x: face, y, z: middle.z + 0.5 }, 2, 1, '#2a2740');

      startShape(BODY_LAYER);

      for (const side of [-0.13, 0.13]) {
        addBox(x, y + side - 0.03, bottom + 2, front + 0.02, y + side + 0.03, top, dark);
      }
    },
  },

  cape: {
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
    firstColour: '#7b6cf6',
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
