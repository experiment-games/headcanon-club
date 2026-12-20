import { HEAD_RADII } from '../avatar/head';
import { addHeadCap } from '../avatar/headCap';
import { mixColours, shadeColour } from '../drawing/colour';
import type { Sculptor } from '../drawing/solids';
import type { Point3D } from '../types';
import type { FaceWearDefinition } from './definition';
import { BODY_LAYER, isDarkColour, WHITE } from './patterns';

const DARK_GLASS = '#221f3a';
const RED = '#e0433d';

/** A mask lies over the hair, in tiles from the head. */
const MASK_THICKNESS = 0.085;

/** Where the strap of an eye patch goes around the head, as a part of its size. */
const STRAP = { bottom: 0, top: 0.16 };

function addStrap(sculptor: Sculptor, head: Point3D, colour: string): void {
  addHeadCap(sculptor, head, colour, 0.012, (height) => (height >= STRAP.bottom && height < STRAP.top ? {} : null));
}

export const FACE_WEAR = {
  glasses: { name: 'Glasses', firstColour: '#2a2740', hasFrames: true },

  sunglasses: { name: 'Sunglasses', firstColour: '#2a2740', hasFrames: true, lenses: [DARK_GLASS, DARK_GLASS] },

  moustache: {
    name: 'Moustache',
    firstColour: '#6b4a2f',
    searchWords: 'funny',

    build({ startShape, addBox }, head, colour) {
      const x = head.x + HEAD_RADII.x;
      const z = Math.round(head.z - HEAD_RADII.z * 0.5);
      startShape(BODY_LAYER);

      for (const side of [-1, 1]) {
        const [minY, maxY] = [head.y, head.y + side * 0.13].sort((first, second) => first - second);
        addBox(x - 0.08, minY, z - 1, x + 0.03, maxY, z + 1, colour, { chamfer: 0.02 });
      }
    },
  },

  starStickers: {
    name: 'Star stickers',
    firstColour: '#ffc94d',
    searchWords: 'cheeks sparkle party',

    build({ startShape, addBox }, head, colour) {
      const z = Math.round(head.z - HEAD_RADII.z * 0.45);
      startShape(BODY_LAYER);

      for (const side of [-1, 1]) {
        const y = head.y + side * HEAD_RADII.y * 0.72;
        const x = head.x + HEAD_RADII.x * 0.72;
        addBox(x - 0.06, y - 0.045, z - 1, x + 0.035, y + 0.045, z + 1, colour);
      }
    },
  },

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

  visor: {
    name: 'Visor',
    firstColour: '#4fd1b8',
    searchWords: 'glow robot future skate city',
    foundAt: 'activity',
    collectedWith: 'rooftopRun',

    build(sculptor, head, colour) {
      const glass = mixColours(colour, WHITE, 0.3);
      sculptor.startShape(BODY_LAYER);
      addHeadCap(sculptor, head, DARK_GLASS, 0.02, (height) => (height >= -0.05 && height < 0.2 ? {} : null));
      sculptor.startShape(BODY_LAYER);
      addHeadCap(sculptor, head, glass, 0.035, (height) => (height >= -0.25 && height < 0.35 ? { minX: 0.02 } : null));
    },
  },

  goggles: {
    name: 'Goggles',
    firstColour: '#ffc94d',
    searchWords: 'inventor pilot workshop glasses',
    foundAt: 'activity',
    collectedWith: 'oddMachine',

    build(sculptor, head, colour) {
      const { startShape, addCylinder, addBox, addMark, turnParts } = sculptor;
      const front = head.x + HEAD_RADII.x;
      const z = Math.round(head.z + 0.12 * HEAD_RADII.z);
      startShape(BODY_LAYER);
      addHeadCap(sculptor, head, '#6b4a2f', 0.025, (height) => (height >= -0.08 && height < 0.3 ? {} : null));
      startShape(BODY_LAYER);
      addBox(front - 0.04, head.y - 0.05, z - 0.5, front + 0.04, head.y + 0.05, z + 1, shadeColour(colour, -0.3));

      for (const side of [-1, 1]) {
        const eye = { x: front - 0.05, y: head.y + side * 0.14, z };

        turnParts(eye, { forward: -90, twist: side * 16 }, () => {
          startShape(BODY_LAYER);
          addCylinder(eye.x, eye.y, 0.135, z, z + 2.4, colour);
          addCylinder(eye.x, eye.y, 0.095, z + 2.4, z + 2.9, '#8fdcf0');
        });

        addMark({ x: front + 0.1, y: eye.y - 0.02, z: z + 1 }, 1, 1, WHITE);
      }
    },
  },

  catMask: {
    name: 'Cat mask',
    firstColour: '#f6efe2',
    searchWords: 'lucky cat festival noodles',
    foundAt: 'activity',
    collectedWith: 'noodles',

    build(sculptor, head, colour, hasHat) {
      const { startShape, addBox, addMark } = sculptor;
      const front = head.x + HEAD_RADII.x + MASK_THICKNESS;
      const ink = isDarkColour(colour) ? WHITE : DARK_GLASS;
      const getZ = (height: number) => Math.round(head.z + height * HEAD_RADII.z);

      if (!hasHat) {
        startShape(BODY_LAYER);

        for (const side of [-1, 1]) {
          const y = head.y + side * 0.15;
          const bottom = getZ(0.55);
          addBox(front - 0.17, y - 0.12, bottom, front - 0.06, y + 0.12, bottom + 6, colour, { taper: [0.03, 0.09] });
          addMark({ x: front - 0.075, y, z: bottom + 4 }, 2, 1, '#f08bb8', [-1, 0]);
        }
      }

      startShape(BODY_LAYER);
      addHeadCap(sculptor, head, colour, MASK_THICKNESS, (height) =>
        height >= -0.95 && height < (hasHat ? 0.3 : 0.85) ? { minX: 0.03 } : null,
      );

      // Eyes that smile, a nose, whiskers and a dot for luck
      for (const side of [-1, 1]) {
        const eye = { x: front - 0.02, y: head.y + side * 0.15, z: getZ(0.1) };
        addMark(eye, 3, 1, ink, [-1, 0]);
        addMark(eye, 1, 1, ink, [-2, 1]);
        addMark(eye, 1, 1, ink, [2, 1]);
        addMark({ x: front - 0.07, y: head.y + side * 0.19, z: getZ(-0.4) }, 2, 1, RED);
      }

      addMark({ x: front, y: head.y, z: getZ(-0.25) }, 2, 1, RED, [-1, 0]);

      if (!hasHat) {
        addMark({ x: front - 0.02, y: head.y, z: getZ(0.5) }, 2, 2, RED, [-1, 0]);
      }
    },
  },

  roundGlasses: {
    name: 'Round glasses',
    firstColour: '#ffc94d',
    searchWords: 'detective clue shine',
    foundAt: 'activity',
    collectedWith: 'cases',
    hasFrames: true,
    lenses: ['#fff6d8', '#ffe9a6'],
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
