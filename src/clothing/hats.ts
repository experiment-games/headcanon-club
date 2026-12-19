import { addHeadCap } from '../avatar/headCap';
import { HEAD_RADII } from '../avatar/head';
import { mixColours, shadeColour } from '../drawing/colour';
import type { HatDefinition } from './definition';
import { getContrast, WHITE } from './patterns';

const LEAF = '#5cb85f';
const FLOWER_COUNT = 8;

/** Where the rim of most hats is, as a part of the size of the head. */
const RIM = 0.2;

export const HATS = {
  beanie: {
    name: 'Beanie',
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
    name: 'Cap',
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
    name: 'Sun hat',
    firstColour: '#f6efe2',
    hairLimit: RIM,

    build(sculptor, head, colour) {
      const rimZ = Math.round(head.z + HEAD_RADII.z * 0.35);
      sculptor.addCylinder(head.x, head.y, 0.46, rimZ, rimZ + 1, colour);
      addHeadCap(sculptor, head, colour, 0.04, (height) => (height >= 0.35 ? {} : null));
      addHeadCap(sculptor, head, getContrast(colour), 0.05, (height) => (height >= 0.4 && height < 0.75 ? {} : null));
    },
  },

  headband: {
    name: 'Headband',

    build(sculptor, head, colour) {
      addHeadCap(sculptor, head, colour, 0.075, (height) => (height >= 0.3 && height < 0.65 ? {} : null));
    },
  },

  headphones: {
    name: 'Headphones',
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

  catEars: {
    name: 'Cat ears',
    firstColour: '#2a2740',
    searchWords: 'kitten animal',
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
    name: 'Flower wreath',
    firstColour: '#e2559a',
    searchWords: 'garland spring',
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
    name: 'Party hat',
    firstColour: '#4fd1b8',
    searchWords: 'birthday cone',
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
    name: 'Wizard hat',
    firstColour: '#7b6cf6',
    searchWords: 'witch magic',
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
