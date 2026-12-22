import { addHeadCap } from '../avatar/headCap';
import { HEAD_RADII } from '../avatar/head';
import { mixColours, shadeColour } from '../drawing/colour';
import type { Vector } from '../types';
import type { HatDefinition } from './definition';
import { BODY_LAYER, getContrast, WHITE } from './patterns';

const LEAF = '#5cb85f';
const FLOWER_COUNT = 8;
const BRASS = '#e0a63c';
const LAMP = '#ffe27a';

/** The cloth of an umbrella hat: how many panels it has, how far it reaches in tiles, and how high it is in pixels. */
const UMBRELLA_PANELS = 8;
const UMBRELLA_REACH = 0.44;
const UMBRELLA_RISE = 5;

/** Where the rim of most hats is, as a part of the size of the head. */
const RIM = 0.2;

/** The brim of a pirate hat has three points: one at the front, and two at the back. */
const BRIM_SEGMENTS = 30;
const BRIM_HEIGHT = 5;

/** From 1 at a point of the brim to 0 in the middle of a side. */
function getPointiness(angle: number): number {
  return ((1 + Math.cos(angle * 3)) / 2) ** 1.4;
}

function getBrimRadius(angle: number): number {
  return 0.4 + 0.12 * getPointiness(angle);
}

export const HATS = {
  beanie: {
    hairLimit: RIM,

    build(sculptor, head, colour) {
      const rim = shadeColour(colour, -0.22);
      addHeadCap(sculptor, head, colour, 0.055, (height) => (height >= RIM ? {} : null));
      addHeadCap(sculptor, head, rim, 0.07, (height) => (height >= RIM && height < 0.5 ? {} : null));
      sculptor.addBall(
        { x: head.x - 0.02, y: head.y, z: head.z + HEAD_RADII.z + 2 },
        { x: 0.1, y: 0.1, z: 2.4 },
        mixColours(colour, WHITE, 0.8),
      );
    },
  },

  cap: {
    hairLimit: RIM,

    build(sculptor, head, colour) {
      const rimZ = Math.round(head.z + HEAD_RADII.z * RIM);
      addHeadCap(sculptor, head, colour, 0.055, (height) => (height >= RIM ? {} : null));
      sculptor.addBox(
        head.x + 0.1,
        head.y - 0.2,
        rimZ,
        head.x + 0.46,
        head.y + 0.2,
        rimZ + 1,
        shadeColour(colour, -0.22),
        { chamfer: 0.1 },
      );
    },
  },

  sunHat: {
    firstColour: '#f6efe2',
    hairLimit: RIM,

    build(sculptor, head, colour) {
      const rimZ = Math.round(head.z + HEAD_RADII.z * 0.35);
      sculptor.addCylinder(head.x, head.y, 0.46, rimZ, rimZ + 1, colour);
      addHeadCap(sculptor, head, colour, 0.04, (height) => (height >= 0.35 ? {} : null));
      addHeadCap(sculptor, head, getContrast(colour), 0.05, (height) => (height >= 0.4 && height < 0.75 ? {} : null));
    },
  },

  bandana: {
    foundAt: 'treasure',
    hairLimit: 0.1,

    build(sculptor, head, colour) {
      const { addBall, addBox, addMark } = sculptor;
      const dots = getContrast(colour);
      const knot = { x: head.x - HEAD_RADII.x - 0.05, y: head.y, z: head.z + 1 };
      addHeadCap(sculptor, head, colour, 0.05, (height) => (height >= 0.1 ? {} : null));

      for (const [side, height] of [
        [-0.17, 3],
        [0.02, 2],
        [0.18, 3],
        [-0.07, 5],
        [0.1, 5],
      ]) {
        addMark({ x: head.x + HEAD_RADII.x - 0.02, y: head.y + side, z: head.z + height }, 1, 1, dots);
      }

      addBall(knot, { x: 0.06, y: 0.07, z: 1.6 }, colour);
      addBox(knot.x - 0.05, knot.y - 0.13, knot.z - 6, knot.x, knot.y - 0.03, knot.z, colour);
      addBox(knot.x - 0.05, knot.y + 0.02, knot.z - 4, knot.x, knot.y + 0.12, knot.z, colour);
    },
  },

  pirateHat: {
    firstColour: '#6b4a2f',
    foundAt: 'treasure',
    hairLimit: RIM,

    build(sculptor, head, colour) {
      const { addBall, addBox, addPrism } = sculptor;

      // High enough for the point at the front to stay above the eyes
      const rimZ = Math.round(head.z + HEAD_RADII.z * RIM) + 3;
      const inside = shadeColour(colour, -0.35);
      const edge = shadeColour(colour, 0.3);
      const crown = { x: HEAD_RADII.x + 0.04, y: HEAD_RADII.y + 0.04, z: 9 };
      addHeadCap(sculptor, head, colour, 0.04, (height) => (height >= RIM ? {} : null));
      addBall({ ...head, z: rimZ }, crown, colour, { minZ: rimZ - 1 }, { squareness: 2.6 });

      const getPoint = (angle: number, radius: number): Vector => [
        head.x + Math.cos(angle) * radius,
        head.y + Math.sin(angle) * radius,
      ];

      for (let i = 0; i < BRIM_SEGMENTS; i++) {
        const start = (i / BRIM_SEGMENTS) * Math.PI * 2;
        const end = ((i + 1) / BRIM_SEGMENTS) * Math.PI * 2;
        const top = rimZ + 1 + Math.round(BRIM_HEIGHT * (1 - getPointiness((start + end) / 2)));

        /** A piece of the brim between two distances from its edge. */
        const createOutline = (inner: number, outer: number): Vector[] => [
          getPoint(start, getBrimRadius(start) - inner),
          getPoint(start, getBrimRadius(start) - outer),
          getPoint(end, getBrimRadius(end) - outer),
          getPoint(end, getBrimRadius(end) - inner),
        ];

        // The brim goes around the crown, and its sides are folded up with a gap in between.
        addPrism(createOutline(0.2, 0.04), createOutline(0.2, 0.04), rimZ - 1, rimZ, inside);
        addPrism(createOutline(0.08, 0.05), createOutline(0.05, 0.02), rimZ, top, inside);
        addPrism(createOutline(0.05, 0.02), createOutline(0.02, -0.01), rimZ - 1, top, colour);
        addPrism(createOutline(0.05, -0.01), createOutline(0.05, -0.01), top, top + 1, edge);
      }

      // A golden button in the middle of every side
      for (const angle of [Math.PI / 3, Math.PI, -Math.PI / 3]) {
        const [x, y] = getPoint(angle, getBrimRadius(angle));
        addBox(x - 0.03, y - 0.03, rimZ + 3, x + 0.03, y + 0.03, rimZ + 5, '#ffc94d');
      }
    },
  },

  headband: {
    build(sculptor, head, colour) {
      addHeadCap(sculptor, head, colour, 0.075, (height) => (height >= 0.3 && height < 0.65 ? {} : null));
    },
  },

  headphones: {
    firstColour: '#4fd1b8',
    hairLimit: 1.2,

    build(sculptor, head, colour) {
      addHeadCap(sculptor, head, shadeColour(colour, -0.3), 0.1, (height) =>
        height >= 0 ? { minX: -0.05, maxX: 0.05 } : null,
      );

      for (const side of [-1, 1]) {
        const ear = { x: head.x, y: head.y + side * (HEAD_RADII.y + 0.07), z: head.z - 0.5 };
        sculptor.addBall(ear, { x: 0.12, y: 0.07, z: 3 }, colour);
      }
    },
  },

  brimmedHat: {
    firstColour: '#6b4a2f',
    foundAt: 'activity',
    collectedWith: 'cases',
    hairLimit: RIM,

    build({ startShape, addCylinder, addBox }, head, colour) {
      const brim = Math.round(head.z + HEAD_RADII.z * 0.42);
      const x = head.x - 0.01;
      startShape(BODY_LAYER);
      addCylinder(head.x, head.y, 0.4, brim, brim + 1, shadeColour(colour, -0.12));
      startShape(BODY_LAYER);
      addCylinder(x, head.y, 0.27, brim + 1, brim + 3, '#2a2740');
      addCylinder(x, head.y, 0.27, brim + 3, brim + 8, colour, { taper: 0.05, bevel: 0.04 });

      // The dent along the top
      addBox(x - 0.14, head.y - 0.03, brim + 7, x + 0.17, head.y + 0.03, brim + 8.2, shadeColour(colour, -0.28));
    },
  },

  noodleHat: {
    foundAt: 'activity',
    collectedWith: 'noodles',
    hairLimit: RIM,

    build({ startShape, addCylinder, addBall, addBox, turnParts }, { x, y, z }, colour) {
      const bottom = Math.round(z + HEAD_RADII.z * 0.6);
      startShape(BODY_LAYER);
      addCylinder(x, y, 0.24, bottom, bottom + 8, colour, { taper: -0.07 });
      addCylinder(x, y, 0.285, bottom + 3, bottom + 5, WHITE, { taper: -0.018 });
      addCylinder(x, y, 0.33, bottom + 7, bottom + 9, WHITE);

      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2;
        const noodle = { x: x + Math.cos(angle) * 0.16, y: y + Math.sin(angle) * 0.16, z: bottom + 9 };
        addBall(noodle, { x: 0.1, y: 0.1, z: 1.8 }, i % 2 ? '#ffe08a' : '#f7c252');
      }

      turnParts({ x, y, z: bottom + 9 }, { sideways: 32 }, () => {
        startShape(BODY_LAYER);

        for (const side of [-0.045, 0.045]) {
          addBox(x + side - 0.02, y - 0.02, bottom + 8, x + side + 0.02, y + 0.02, bottom + 15, '#b9733f');
        }
      });
    },
  },

  studioHeadphones: {
    firstColour: '#7b6cf6',
    foundAt: 'stand',
    hairLimit: 1.2,

    build(sculptor, head, colour) {
      addHeadCap(sculptor, head, '#2a2740', 0.13, (height) => (height >= 0 ? { minX: -0.08, maxX: 0.08 } : null));

      for (const side of [-1, 1]) {
        const ear = { x: head.x, y: head.y + side * (HEAD_RADII.y + 0.08), z: head.z - 0.5 };
        const light = { ...ear, y: ear.y + side * 0.035 };
        sculptor.startShape(BODY_LAYER);
        sculptor.addBall(ear, { x: 0.16, y: 0.08, z: 4.2 }, '#2a2740');
        sculptor.addBall(light, { x: 0.12, y: 0.07, z: 3 }, mixColours(colour, WHITE, 0.2));
        sculptor.addMark({ ...ear, y: ear.y + side * 0.1 }, 2, 2, WHITE);
      }
    },
  },

  propellerHat: {
    firstColour: '#ee5a5a',
    foundAt: 'activity',
    collectedWith: 'craneStacking',
    hairLimit: RIM,

    build(sculptor, head, colour) {
      const { startShape, addBox, addBall, turnParts } = sculptor;
      const top = Math.round(head.z + HEAD_RADII.z) + 1;
      const x = head.x - 0.02;
      const other = getContrast(colour);
      addHeadCap(sculptor, head, colour, 0.055, (height) => (height >= RIM ? {} : null));
      addHeadCap(sculptor, head, other, 0.062, (height) => (height >= RIM ? { minY: -0.07, maxY: 0.07 } : null));
      addHeadCap(sculptor, head, '#ffc94d', 0.07, (height) => (height >= RIM && height < 0.42 ? {} : null));

      startShape(BODY_LAYER);
      addBox(x - 0.025, head.y - 0.025, top, x + 0.025, head.y + 0.025, top + 4, '#8d96b3');

      for (const [side, blade] of [
        [-1, '#5ec8ff'],
        [1, '#ffc94d'],
      ] as const) {
        turnParts({ x, y: head.y, z: top + 4 }, { twist: 24, sideways: side * 8 }, () => {
          startShape(BODY_LAYER);
          addBox(
            x - 0.06,
            Math.min(head.y, head.y + side * 0.3),
            top + 4,
            x + 0.06,
            Math.max(head.y, head.y + side * 0.3),
            top + 5.2,
            blade,
            { chamfer: 0.03 },
          );
        });
      }

      startShape(BODY_LAYER);
      addBall({ x, y: head.y, z: top + 5.4 }, { x: 0.05, y: 0.05, z: 1.3 }, WHITE);
    },
  },

  antennaBand: {
    firstColour: '#4fd1b8',
    foundAt: 'activity',
    collectedWith: 'scrapyardRun',
    hairLimit: 1.2,

    build(sculptor, head, colour) {
      const { startShape, addBall, addCylinder, addMark, turnParts } = sculptor;
      const root = { x: head.x - 0.015, y: head.y, z: Math.round(head.z + HEAD_RADII.z) + 1 };
      addHeadCap(sculptor, head, colour, 0.1, (height) => (height >= 0 ? { minX: -0.06, maxX: 0.06 } : null));

      // A bolt over each ear, like a robot has
      for (const side of [-1, 1]) {
        const ear = { x: head.x, y: head.y + side * (HEAD_RADII.y + 0.06), z: head.z - 0.5 };
        startShape(BODY_LAYER);
        addBall(ear, { x: 0.11, y: 0.06, z: 2.8 }, BRASS);
        addMark({ ...ear, y: ear.y + side * 0.06 }, 1, 1, shadeColour(BRASS, -0.35));
      }

      // The antenna is a spring, so it leans a little
      startShape(BODY_LAYER);
      addCylinder(root.x, root.y, 0.075, root.z - 0.5, root.z + 1, BRASS);

      turnParts(root, { sideways: 10, forward: 6 }, () => {
        addCylinder(root.x, root.y, 0.028, root.z + 1, root.z + 5, '#4b4866');

        for (const coil of [1.4, 3.2]) {
          addCylinder(root.x, root.y, 0.05, root.z + coil, root.z + coil + 0.9, '#dfe5f4');
        }

        startShape(BODY_LAYER);
        addBall({ ...root, z: root.z + 6.6 }, { x: 0.095, y: 0.095, z: 2.2 }, LAMP);
        addCylinder(root.x, root.y, 0.07, root.z + 5.4, root.z + 7.8, LAMP, { isGlowing: true });
        addMark({ x: root.x + 0.095, y: root.y, z: root.z + 7.2 }, 1, 1, WHITE, [-1, -1]);
      });
    },
  },

  umbrellaHat: {
    firstColour: '#e2559a',
    foundAt: 'activity',
    collectedWith: 'gloopTunnels',
    hairLimit: 1.2,

    build(sculptor, head, colour) {
      const { startShape, addPrism, addCylinder, addBall } = sculptor;
      const x = head.x - 0.015;
      const top = Math.round(head.z + HEAD_RADII.z);
      const rim = top + 2;
      const light = mixColours(colour, WHITE, 0.45);
      const getPoint = (panel: number, reach: number): Vector => {
        const angle = (panel / UMBRELLA_PANELS) * Math.PI * 2;

        return [x + Math.cos(angle) * reach, head.y + Math.sin(angle) * reach];
      };

      addHeadCap(sculptor, head, shadeColour(colour, -0.3), 0.08, (height) =>
        height >= 0 ? { minX: -0.05, maxX: 0.05 } : null,
      );
      startShape(BODY_LAYER);
      addCylinder(x, head.y, 0.03, top, rim + UMBRELLA_RISE, '#8d96b3');

      // The cloth, with a dent in the rim of every panel
      startShape(BODY_LAYER);

      for (let panel = 0; panel < UMBRELLA_PANELS; panel++) {
        addPrism(
          [
            getPoint(panel, UMBRELLA_REACH),
            getPoint(panel + 0.5, UMBRELLA_REACH * 0.93),
            getPoint(panel + 1, UMBRELLA_REACH),
          ],
          [getPoint(panel, 0.03), getPoint(panel + 0.5, 0.03), getPoint(panel + 1, 0.03)],
          rim,
          rim + UMBRELLA_RISE,
          panel % 2 ? colour : light,
        );
      }

      startShape(BODY_LAYER);
      addBall({ x, y: head.y, z: rim + UMBRELLA_RISE + 1 }, { x: 0.05, y: 0.05, z: 1.4 }, '#ffc94d');
    },
  },

  catEars: {
    firstColour: '#2a2740',
    isUnlockable: true,
    hairLimit: 1.2,

    build({ addBox, addMark }, head, colour) {
      const bottom = Math.round(head.z + HEAD_RADII.z * 0.6);

      for (const side of [-0.17, 0.17]) {
        const y = head.y + side;
        addBox(head.x - 0.07, y - 0.13, bottom, head.x + 0.07, y + 0.13, bottom + 9, colour, { taper: [0.05, 0.11] });
        addMark({ x: head.x + 0.04, y, z: bottom + 5 }, 2, 2, '#f08bb8', [-1, 0]);
      }
    },
  },

  flowerWreath: {
    firstColour: '#e2559a',
    isUnlockable: true,
    hairLimit: 1.2,

    build(sculptor, head, colour) {
      addHeadCap(sculptor, head, LEAF, 0.08, (height) => (height >= 0.45 && height < 0.7 ? {} : null));

      for (let i = 0; i < FLOWER_COUNT; i++) {
        const angle = (i / FLOWER_COUNT) * Math.PI * 2;
        const flower = {
          x: head.x + Math.cos(angle) * (HEAD_RADII.x + 0.05),
          y: head.y + Math.sin(angle) * (HEAD_RADII.y + 0.05),
          z: head.z + HEAD_RADII.z * 0.6,
        };
        sculptor.addBall(flower, { x: 0.075, y: 0.075, z: 1.7 }, i % 2 ? mixColours(colour, WHITE, 0.7) : colour);
      }
    },
  },

  partyHat: {
    firstColour: '#4fd1b8',
    isUnlockable: true,
    hairLimit: 1.1,

    build({ addCylinder, addBall }, head, colour) {
      const bottom = Math.round(head.z + HEAD_RADII.z - 1);

      for (let i = 0; i < 4; i++) {
        const stripe = i % 2 ? getContrast(colour) : colour;
        addCylinder(head.x, head.y, 0.24 - i * 0.055, bottom + i * 2, bottom + i * 2 + 2, stripe, { taper: 0.05 });
      }

      addBall({ x: head.x, y: head.y, z: bottom + 9 }, { x: 0.07, y: 0.07, z: 1.5 }, WHITE);
    },
  },

  wizardHat: {
    firstColour: '#7b6cf6',
    isUnlockable: true,
    hairLimit: RIM,

    build({ addCylinder, addMark }, head, colour) {
      const rimZ = Math.round(head.z + HEAD_RADII.z * 0.4);
      addCylinder(head.x, head.y, 0.44, rimZ, rimZ + 1, colour);
      addCylinder(head.x, head.y, 0.29, rimZ + 1, rimZ + 3, getContrast(colour), { taper: 0.02 });
      addCylinder(head.x, head.y, 0.27, rimZ + 3, rimZ + 9, colour, { taper: 0.12 });
      addCylinder(head.x - 0.02, head.y, 0.15, rimZ + 9, rimZ + 14, colour, { taper: 0.12 });
      addMark({ x: head.x + 0.2, y: head.y, z: rimZ + 6 }, 2, 2, '#ffc94d');
    },
  },
} satisfies Record<string, HatDefinition>;
