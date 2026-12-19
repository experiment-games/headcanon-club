import { COLOURS } from '../drawing/palette';
import { mixColours } from '../drawing/colour';
import type { TopDefinition } from './definition';
import { drapeCloth } from './drape';
import { addChestPicture, addHood, BODY_LAYER, getContrast, WHITE } from './patterns';

const RAINBOW = ['#7b6cf6', '#3fa7e0', '#5cc46c', '#ffc94d', '#ee5a5a'];

/** How far a robe hangs below the hips, and how high the edge along its bottom is, in pixels. */
const ROBE_LENGTH = 9;
const ROBE_EDGE_HEIGHT = 2;

/** The same for a coat. */
const COAT_LENGTH = 5;

const STAR = ['..#..', '#####', '.###.', '.#.#.'];

export const TOPS = {
  tshirt: { name: 'T-shirt' },

  longSleeves: { name: 'Long sleeves', hasLongSleeves: true },

  stripedShirt: {
    name: 'Stripes',
    hasLongSleeves: true,
    getStripes: (colour) => [colour, getContrast(colour), colour, getContrast(colour), colour],
  },

  hoodie: {
    name: 'Hoodie',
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
    name: 'Jacket',
    hasLongSleeves: true,

    addDetails({ addBox }, { x, y, front, bottom, top }) {
      addBox(x, y - 0.07, bottom, front + 0.015, y + 0.07, top - 1, WHITE);
    },
  },

  starJumper: {
    name: 'Star jumper',
    searchWords: 'sweater',
    isUnlockable: true,
    hasLongSleeves: true,

    addDetails(sculptor, torso, colour) {
      addChestPicture(sculptor, torso, STAR, colour === '#ffc94d' ? WHITE : '#ffc94d');
    },
  },

  rainbowJumper: {
    name: 'Rainbow jumper',
    searchWords: 'sweater stripes colours',
    isUnlockable: true,
    hasLongSleeves: true,
    getStripes: () => RAINBOW,
  },

  dinosaurHoodie: {
    name: 'Dinosaur',
    searchWords: 'hoodie dino dragon spikes',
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
    name: 'Space suit',
    searchWords: 'astronaut rocket',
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
    name: "Captain's coat",
    searchWords: 'pirate jacket ship',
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

  robe: {
    name: 'Robe',
    searchWords: 'wizard witch magic gown',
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
