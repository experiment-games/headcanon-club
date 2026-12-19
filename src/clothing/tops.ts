import { COLOURS } from '../drawing/palette';
import { mixColours } from '../drawing/colour';
import type { TopDefinition } from './definition';
import { addChestPicture, addHood, BODY_LAYER, getContrast, WHITE } from './patterns';

const RAINBOW = ['#7b6cf6', '#3fa7e0', '#5cc46c', '#ffc94d', '#ee5a5a'];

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
} satisfies Record<string, TopDefinition>;
