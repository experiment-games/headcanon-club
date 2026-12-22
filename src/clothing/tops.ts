import { COLOURS } from '../drawing/palette';
import { mixColours, shadeColour } from '../drawing/colour';
import type { TopDefinition } from './definition';
import { drapeCloth } from './drape';
import { addChestPicture, addHood, BODY_LAYER, getContrast, WHITE } from './patterns';

const RAINBOW = ['#7b6cf6', '#3fa7e0', '#5cc46c', '#ffc94d', '#ee5a5a'];

/** How far a robe hangs below the hips, and how high the edge along its bottom is, in pixels. */
const ROBE_LENGTH = 9;
const ROBE_EDGE_HEIGHT = 2;

/** The same for a coat. */
const COAT_LENGTH = 5;

/** A long coat ends just above the ankles. */
const LONG_COAT_LENGTH = 8;

const GOLD = '#ffc94d';
const DRAGON = ['.###....', '##.##...', '....##..', '..###...', '.##.....', '.##..##.', '..####.#'];
const DRAGON_PIXEL = 0.058;

const STAR = ['..#..', '#####', '.###.', '.#.#.'];

export const TOPS = {
  tshirt: {},

  longSleeves: { hasLongSleeves: true },

  stripedShirt: {
    hasLongSleeves: true,
    getStripes: (colour) => [colour, getContrast(colour), colour, getContrast(colour), colour],
  },

  hoodie: {
    hasLongSleeves: true,

    addDetails(sculptor, torso, colour) {
      const { x, y, front, bottom, top } = torso;
      sculptor.addBox(x, y - 0.13, bottom + 1, front + 0.015, y + 0.13, bottom + 4, mixColours(colour, WHITE, 0.2));
      sculptor.addMark({ x: front, y: y - 0.07, z: top - 2 }, 1, 3, WHITE);
      sculptor.addMark({ x: front, y: y + 0.07, z: top - 2 }, 1, 3, WHITE);
      addHood(sculptor, torso, colour);
    },
  },

  jacket: {
    hasLongSleeves: true,

    addDetails({ addBox }, { x, y, front, bottom, top }) {
      addBox(x, y - 0.07, bottom, front + 0.015, y + 0.07, top - 1, WHITE);
    },
  },

  starJumper: {
    isUnlockable: true,
    hasLongSleeves: true,

    addDetails(sculptor, torso, colour) {
      addChestPicture(sculptor, torso, STAR, colour === '#ffc94d' ? WHITE : '#ffc94d');
    },
  },

  rainbowJumper: {
    isUnlockable: true,
    hasLongSleeves: true,
    getStripes: () => RAINBOW,
  },

  dinosaurHoodie: {
    isUnlockable: true,
    pictureFacing: 3,
    hasLongSleeves: true,

    addDetails(sculptor, torso, colour) {
      const { startShape, addBox } = sculptor;
      const { x, y, front, back, bottom, top } = torso;
      addBox(x, y - 0.12, bottom, front + 0.015, y + 0.12, top - 2, mixColours(colour, WHITE, 0.55));
      addHood(sculptor, torso, colour);
      startShape(BODY_LAYER);

      for (const z of [bottom - 1, bottom + 3]) {
        addBox(back - 0.14, y - 0.04, z, x, y + 0.04, z + 3, getContrast(colour), { taper: [0.05, 0.01] });
      }

      addBox(back - 0.22, y - 0.04, top - 3, back - 0.1, y + 0.04, top, getContrast(colour), { taper: [0.04, 0.01] });
    },
  },

  spaceSuit: {
    isUnlockable: true,
    hasLongSleeves: true,

    addDetails({ startShape, addBox, addCylinder, addMark }, { x, y, front, bottom, top }, colour) {
      addBox(x, y - 0.14, bottom + 3, front + 0.03, y + 0.14, bottom + 7, COLOURS.dark);
      addMark({ x: front + 0.03, y: y - 0.07, z: bottom + 5 }, 1, 2, '#ee5a5a');
      addMark({ x: front + 0.03, y, z: bottom + 5 }, 1, 2, '#ffc94d');
      addMark({ x: front + 0.03, y: y + 0.07, z: bottom + 5 }, 1, 2, '#4fd1b8');
      startShape(BODY_LAYER);
      addCylinder(x, y, 0.22, top - 1, top + 1, getContrast(colour));
    },
  },

  captainCoat: {
    firstTrim: '#f6efe2',
    foundAt: 'treasure',
    hasLongSleeves: true,

    addDetails({ startShape, addBox, addCylinder, addMark }, { x, y, front, bottom, top }, _colour, trim) {
      addBox(x, y - 0.06, bottom, front + 0.012, y + 0.06, top - 1, WHITE);

      for (const side of [-1, 1]) {
        const middle = y + side * 0.085;
        addBox(x, middle - 0.025, bottom, front + 0.025, middle + 0.025, top - 1, trim);

        for (const height of [2, 5, 8]) {
          addMark({ x: front + 0.02, y: y + side * 0.16, z: bottom + height }, 1, 1, '#ffc94d');
        }
      }

      startShape(BODY_LAYER);
      addCylinder(x, y, 0.22, top - 2, top + 1, trim);
    },

    addSkirt({ startShape, addBox, addPrism }, space, colour, trim) {
      const { x, y, z, width, depth, legEdges, highestAnkle, isSeated } = space;
      startShape(BODY_LAYER);

      if (isSeated) {
        const front = x + 0.3;
        addBox(x - depth, y - width - 0.03, z, front, y + width + 0.03, z + 4, colour, { chamfer: 0.05, bevel: 0.03 });
        addBox(front - 0.05, y - width - 0.04, z, front + 0.01, y + width + 0.04, z + 1, trim);

        return;
      }

      const hem = { z: Math.max(z - COAT_LENGTH, Math.ceil(highestAnkle)), width: width + 0.08, depth: depth + 0.08 };
      const waist = { z: z + 3, width: width + 0.01, depth: depth + 0.01 };

      for (const slice of drapeCloth({ x, y, hem, waist, chamfer: 0.08 }, legEdges)) {
        addPrism(slice.bottom, slice.top, slice.minZ, slice.maxZ, slice.minZ < hem.z + 1 ? trim : colour);
      }
    },
  },

  neonJacket: {
    firstColour: '#3a3658',
    firstTrim: '#e2559a',
    foundAt: 'activity',
    collectedWith: 'rooftopRun',
    hasLongSleeves: true,
    gloves: '#2a2740',

    addDetails({ startShape, addBox }, { x, y, front, back, shoulderWidth, bottom, top }, colour, trim) {
      const glowing = { isGlowing: true };
      const neon = mixColours(trim, WHITE, 0.25);
      addBox(x, y - 0.05, bottom, front + 0.012, y + 0.05, top - 1, WHITE);

      for (const side of [-1, 1]) {
        const middle = y + side * 0.07;
        const shoulder = y + side * (shoulderWidth - 0.05);
        addBox(x, middle - 0.02, bottom, front + 0.025, middle + 0.02, top, neon, glowing);
        addBox(back - 0.015, shoulder - 0.02, bottom + 1, front + 0.015, shoulder + 0.02, top - 2, neon, glowing);
      }

      const halfWidth = shoulderWidth * 0.8;
      addBox(back - 0.02, y - halfWidth, bottom + 4, x, y + halfWidth, bottom + 5, neon, glowing);

      // Collar that stands up
      startShape(BODY_LAYER);
      addBox(back - 0.02, y - 0.17, top - 1, x - 0.02, y + 0.17, top + 3, colour, { chamfer: 0.05 });
      addBox(back - 0.025, y - 0.175, top + 2, x - 0.015, y + 0.175, top + 3, neon, glowing);
    },
  },

  longCoat: {
    firstColour: '#6b4a2f',
    firstTrim: '#3a3658',
    foundAt: 'activity',
    collectedWith: 'cases',
    hasLongSleeves: true,

    addDetails({ startShape, addBox, addMark }, torso, colour, trim) {
      const { x, y, front, back, shoulderWidth, bottom, top } = torso;
      const light = mixColours(colour, WHITE, 0.16);
      const belt = { width: shoulderWidth - 0.005, depth: 0.016 };
      addBox(x, y - 0.05, top - 5, front + 0.01, y + 0.05, top, WHITE);

      for (const side of [-1, 1]) {
        const lapel = y + side * 0.1;
        addBox(x, lapel - 0.05, top - 6, front + 0.03, lapel + 0.05, top, light, { taper: [0, 0.02] });
        addMark({ x: front + 0.01, y: y + side * 0.09, z: bottom + 4 }, 1, 1, GOLD);
      }

      addBox(back - 0.02, y - shoulderWidth, top - 4, x, y + shoulderWidth, top - 3, light);

      startShape(BODY_LAYER);
      addBox(back - belt.depth, y - belt.width, bottom, front + belt.depth, y + belt.width, bottom + 2, trim, {
        chamfer: 0.05,
      });
      addMark({ x: front + 0.02, y, z: bottom + 1 }, 3, 2, GOLD);

      // Collar that stands up
      startShape(BODY_LAYER);
      addBox(back - 0.03, y - 0.2, top - 1, x + 0.02, y + 0.2, top + 3, light, { chamfer: 0.06 });
    },

    addSkirt({ startShape, addBox, addPrism }, space, colour, trim) {
      const { x, y, z, width, depth, legEdges, highestAnkle, isSeated } = space;
      startShape(BODY_LAYER);

      if (isSeated) {
        const front = x + 0.34;
        addBox(x - depth, y - width - 0.03, z, front, y + width + 0.03, z + 4, colour, { chamfer: 0.05, bevel: 0.03 });
        addBox(front - 0.05, y - width - 0.04, z, front + 0.01, y + width + 0.04, z + 1, trim);

        return;
      }

      const hemZ = Math.max(z - LONG_COAT_LENGTH, Math.ceil(highestAnkle));
      const hem = { z: hemZ, width: width + 0.09, depth: depth + 0.09 };
      const waist = { z: z + 3, width: width + 0.01, depth: depth + 0.01 };

      for (const slice of drapeCloth({ x, y, hem, waist, chamfer: 0.08 }, legEdges)) {
        addPrism(slice.bottom, slice.top, slice.minZ, slice.maxZ, colour);
      }
    },
  },

  dragonJacket: {
    firstTrim: '#2a2740',
    foundAt: 'activity',
    collectedWith: 'noodles',
    pictureFacing: 3,
    hasLongSleeves: true,

    addDetails({ startShape, addBox, addMark }, torso, _colour, trim) {
      const { x, y, front, back, shoulderWidth, bottom, top } = torso;
      const halfWidth = shoulderWidth - 0.02;
      addBox(x, y - 0.025, bottom, front + 0.015, y + 0.025, top - 1, GOLD);
      addBox(back - 0.012, y - halfWidth, bottom - 1, front + 0.012, y + halfWidth, bottom + 1, trim, {
        chamfer: 0.05,
      });

      // A golden dragon winds over the back.
      DRAGON.forEach((row, i) => {
        const left = y + (row.length / 2) * DRAGON_PIXEL;

        for (const { index, 0: run } of row.matchAll(/#+/g)) {
          const maxY = left - index * DRAGON_PIXEL;
          addBox(back - 0.02, maxY - run.length * DRAGON_PIXEL, top - 3 - i, x, maxY, top - 2 - i, GOLD);
        }
      });

      addMark({ x: front, y: y + 0.12, z: bottom + 6 }, 2, 2, GOLD);

      startShape(BODY_LAYER);
      addBox(back - 0.02, y - 0.18, top - 1, front - 0.06, y + 0.18, top + 1, trim, { chamfer: 0.06 });
    },
  },

  rivetJacket: {
    firstColour: '#1f5c57',
    firstTrim: '#6b4a2f',
    foundAt: 'activity',
    collectedWith: 'scrapyardRun',
    hasLongSleeves: true,
    gloves: '#6b4a2f',

    addDetails({ startShape, addBox, addCylinder, addMark }, torso, colour, trim) {
      const { x, y, front, back, shoulderWidth, bottom, top } = torso;
      const dark = mixColours(colour, '#2a2740', 0.3);
      const halfWidth = shoulderWidth - 0.02;

      // A flap down the front, with a rivet in every corner
      addBox(x, y - 0.06, bottom, front + 0.014, y + 0.06, top - 1, dark);

      for (const side of [-1, 1]) {
        for (const height of [1.5, 5, 8.5]) {
          addMark({ x: front + 0.014, y: y + side * 0.05, z: bottom + height }, 1, 1, GOLD);
        }
      }

      // The lamp on the chest, which robots have too
      addBox(x, y + 0.085, top - 5.5, front + 0.02, y + 0.185, top - 2, '#f8ecd2');
      addBox(x, y + 0.105, top - 4.6, front + 0.03, y + 0.165, top - 3, '#ffe27a', { isGlowing: true });

      // A plate on the back, with slits that let the warm air out
      addBox(back - 0.016, y - 0.11, bottom + 3, x, y + 0.11, top - 2.5, dark);

      for (const height of [4.5, 6.5]) {
        addBox(back - 0.02, y - 0.07, bottom + height, x, y + 0.07, bottom + height + 0.8, '#2a2740');
      }

      for (const side of [-1, 1]) {
        addMark({ x: back - 0.016, y: y + side * 0.1, z: top - 3 }, 1, 1, GOLD);
        addMark({ x: back - 0.016, y: y + side * 0.1, z: bottom + 3.5 }, 1, 1, GOLD);
      }

      startShape(BODY_LAYER);
      addBox(back - 0.014, y - halfWidth, bottom - 1, front + 0.014, y + halfWidth, bottom + 1, trim, {
        chamfer: 0.05,
      });
      addMark({ x: front + 0.014, y, z: bottom }, 2, 2, GOLD);

      startShape(BODY_LAYER);
      addCylinder(x, y, 0.22, top - 1, top + 1, trim);
    },
  },

  raincoat: {
    firstColour: '#ffc94d',
    firstTrim: '#2f376b',
    foundAt: 'activity',
    collectedWith: 'gloopTunnels',
    hasLongSleeves: true,

    addDetails({ startShape, addBox, addMark }, torso, colour, trim) {
      const { x, y, front, back, shoulderWidth, bottom, top } = torso;
      const fold = shadeColour(colour, -0.14);

      // The flap over the zip, with a toggle on it at three heights
      addBox(x, y - 0.045, bottom, front + 0.014, y + 0.045, top - 1, fold);

      for (const height of [1.5, 4.5, 7.5]) {
        addMark({ x: front + 0.014, y, z: bottom + height }, 2, 1, trim);
      }

      for (const side of [-1, 1]) {
        const pocket = y + side * (shoulderWidth - 0.08);
        addBox(x, pocket - 0.05, bottom + 1, front + 0.02, pocket + 0.05, bottom + 2.4, fold);

        // The cords of the hood
        addMark({ x: front, y: y + side * 0.09, z: top - 2 }, 1, 2, trim);
      }

      // The pleat down the back
      addBox(back - 0.014, y - 0.02, bottom, x, y + 0.02, top - 5, fold);

      // The hood hangs open on the back, so its lining shows
      startShape(BODY_LAYER);
      addBox(back - 0.14, y - 0.19, top - 5, x - 0.08, y + 0.19, top + 1, colour, { chamfer: 0.07 });
      addBox(back - 0.11, y - 0.14, top + 1, x - 0.1, y + 0.14, top + 1.6, trim, { chamfer: 0.05 });
      startShape(BODY_LAYER);
      addBox(back - 0.02, y - 0.19, top - 1, front - 0.05, y + 0.19, top + 1, colour, { chamfer: 0.06 });
    },

    addSkirt({ startShape, addBox, addPrism }, space, colour) {
      const { x, y, z, width, depth, legEdges, highestAnkle, isSeated } = space;
      const fold = shadeColour(colour, -0.14);
      startShape(BODY_LAYER);

      if (isSeated) {
        const front = x + 0.3;
        addBox(x - depth, y - width - 0.03, z, front, y + width + 0.03, z + 4, colour, { chamfer: 0.05, bevel: 0.03 });
        addBox(front - 0.05, y - width - 0.04, z, front + 0.01, y + width + 0.04, z + 1, fold);

        return;
      }

      // It flares out, so that the rain drips past the boots
      const hem = { z: Math.max(z - COAT_LENGTH, Math.ceil(highestAnkle)), width: width + 0.1, depth: depth + 0.1 };
      const waist = { z: z + 3, width: width + 0.01, depth: depth + 0.01 };

      for (const slice of drapeCloth({ x, y, hem, waist, chamfer: 0.08 }, legEdges)) {
        addPrism(slice.bottom, slice.top, slice.minZ, slice.maxZ, slice.minZ < hem.z + 1 ? fold : colour);
      }
    },
  },

  robe: {
    firstColour: '#2f376b',
    firstTrim: '#ffc94d',
    foundAt: 'stand',
    hasLongSleeves: true,

    addDetails({ startShape, addBox, addCylinder }, { x, y, front, bottom, top }, _colour, trim) {
      addBox(x, y - 0.035, bottom, front + 0.02, y + 0.035, top - 1, trim);
      startShape(BODY_LAYER);
      addCylinder(x, y, 0.21, top - 1, top + 1, trim);
    },

    addSkirt({ startShape, addBox, addPrism }, space, colour, trim) {
      const { x, y, z, width, depth, legEdges, highestAnkle, isSeated } = space;
      startShape(BODY_LAYER);

      if (isSeated) {
        const front = x + 0.4;
        addBox(x - depth, y - width - 0.04, z, front, y + width + 0.04, z + 5, colour, { chamfer: 0.05, bevel: 0.03 });
        addBox(front - 0.07, y - width - 0.05, z - 1, front + 0.01, y + width + 0.05, z + 1, trim);

        return;
      }

      // Like a skirt, but down to the ankles.
      const hem = { z: Math.max(z - ROBE_LENGTH, Math.ceil(highestAnkle)), width: width + 0.1, depth: depth + 0.1 };
      const waist = { z: z + 3, width: width + 0.01, depth: depth + 0.01 };

      for (const slice of drapeCloth({ x, y, hem, waist, chamfer: 0.08 }, legEdges)) {
        const isEdge = slice.minZ < hem.z + ROBE_EDGE_HEIGHT;
        addPrism(slice.bottom, slice.top, slice.minZ, slice.maxZ, isEdge ? trim : colour);
      }
    },
  },
} satisfies Record<string, TopDefinition>;
