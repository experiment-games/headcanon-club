import { shadeColour } from '../drawing/colour';
import { COLOURS } from '../drawing/palette';
import type { SolidDefinition } from './catalogue';

const PIANO_WOOD = '#6b3a2a';
const BRICK = '#b5573f';
const STONE = '#8f8a99';
const TEDDY = '#b27a45';
const TEDDY_LIGHT = '#e6bf8f';
const BEANBAG = '#7b6cf6';

/** The height of each of the two flames in the fireplace, per frame. */
const FLAME_HEIGHTS = [
  [13, 9],
  [10, 14],
  [15, 11],
];

/** How high the two blobs in the lava lamp float, per frame. */
const BLOB_HEIGHTS = [
  [19, 27],
  [21, 25],
  [24, 22],
  [21, 25],
];

// Extras that players unlock with coins. Read the rules on coins in CONVENTIONS.md before changing a price.
export const UNLOCKABLE_ITEMS: Record<string, SolidDefinition> = {
  beanbag: {
    name: 'Beanbag',
    unlockPrice: 5,
    width: 1,
    depth: 1,
    seats: [[0, 0]],
    seatHeight: 8,
    build({ addBox, addTaperedBox }) {
      // Layers that get wider and narrower again, to look soft
      addBox(0.16, 0.16, 0, 0.84, 0.84, 2, shadeColour(BEANBAG, -0.12));
      addTaperedBox(0.06, 0.06, 2, 0.94, 0.94, 8, 0.1, BEANBAG);
      addBox(0.12, 0.18, 8, 0.36, 0.82, 13, shadeColour(BEANBAG, 0.06), 'back');
      addBox(0.16, 0.26, 13, 0.32, 0.74, 16, shadeColour(BEANBAG, 0.12), 'back');
    },
  },

  lavaLamp: {
    name: 'Lava lamp',
    unlockPrice: 15,
    width: 1,
    depth: 1,
    frameCount: 4,
    framesPerSecond: 1.2,
    getLight: () => ({ z: 24, radius: 40, colour: '#c58bff', intensity: 0.6 }),
    build({ addBox, addTaperedBox, addGlass }, _state, frame) {
      const [lowBlob, highBlob] = BLOB_HEIGHTS[frame];

      // Side table
      addBox(0.3, 0.3, 0, 0.7, 0.7, 2, COLOURS.darkWood);
      addBox(0.44, 0.44, 2, 0.56, 0.56, 11, COLOURS.darkWood);
      addBox(0.14, 0.14, 11, 0.86, 0.86, 13, COLOURS.wood);

      // Lamp, with blobs that float inside the glass
      addTaperedBox(0.34, 0.34, 13, 0.66, 0.66, 18, 0.06, COLOURS.metal);
      addBox(0.38, 0.38, 18, 0.62, 0.62, 32, { top: '#8a5bd6', left: '#7a4cc9', right: '#633ab0' });
      addBox(0.46, 0.46, lowBlob, 0.6, 0.6, lowBlob + 4, '#ff7ac8');
      addBox(0.42, 0.42, highBlob, 0.54, 0.54, highBlob + 3, '#ffa1d8');
      addGlass(0.38, 0.38, 18, 0.62, 0.62, 32, {
        top: '#b08cf0',
        left: 'rgba(160,120,255,.2)',
        right: 'rgba(110,70,210,.2)',
      });
      addTaperedBox(0.38, 0.38, 32, 0.62, 0.62, 36, 0.06, COLOURS.metal);
    },
  },

  teddy: {
    name: 'Giant teddy',
    unlockPrice: 20,
    width: 1,
    depth: 1,
    build({ addBox }) {
      const head = shadeColour(TEDDY, 0.1);

      // Legs and feet
      for (const y of [0.16, 0.6]) {
        addBox(0.6, y, 0, 0.9, y + 0.24, 7, TEDDY);
        addBox(0.9, y + 0.05, 1, 0.92, y + 0.19, 6, TEDDY_LIGHT);
      }

      // Body, arms and bow tie
      addBox(0.22, 0.24, 0, 0.6, 0.76, 15, TEDDY);
      addBox(0.6, 0.41, 2, 0.63, 0.59, 11, TEDDY_LIGHT);
      addBox(0.36, 0.1, 6, 0.6, 0.24, 13, shadeColour(TEDDY, -0.08));
      addBox(0.36, 0.76, 6, 0.6, 0.9, 13, shadeColour(TEDDY, -0.08));
      addBox(0.6, 0.36, 12, 0.66, 0.64, 15, '#e0433d');

      // Head, wider than the body
      addBox(0.18, 0.16, 15, 0.64, 0.84, 29, head);
      addBox(0.64, 0.36, 16, 0.74, 0.64, 22, TEDDY_LIGHT);
      addBox(0.74, 0.43, 19, 0.77, 0.57, 22, COLOURS.dark);
      addBox(0.64, 0.26, 23, 0.66, 0.35, 26, COLOURS.dark);
      addBox(0.64, 0.65, 23, 0.66, 0.74, 26, COLOURS.dark);

      for (const y of [0.1, 0.66]) {
        addBox(0.34, y, 29, 0.46, y + 0.24, 34, head);
        addBox(0.46, y + 0.06, 29, 0.48, y + 0.18, 33, TEDDY_LIGHT);
      }
    },
  },

  fireplace: {
    name: 'Fireplace',
    unlockPrice: 30,
    width: 1,
    depth: 2,
    frameCount: 3,
    framesPerSecond: 5,
    getLight: () => ({ z: 12, radius: 70, colour: '#ff9a3c', intensity: 0.9 }),
    build({ addBox, addTaperedBox }, _state, frame) {
      const [firstFlame, secondFlame] = FLAME_HEIGHTS[frame];

      // Hearth, chimney breast and mantelpiece
      addBox(0.06, 0.06, 0, 0.8, 1.94, 3, STONE);
      addBox(0.08, 0.5, 3, 0.12, 1.5, 27, BRICK);
      addBox(0.12, 0.5, 3, 0.2, 1.5, 27, COLOURS.dark);
      addBox(0.08, 0.12, 3, 0.6, 0.5, 27, BRICK);
      addBox(0.08, 1.5, 3, 0.6, 1.88, 27, BRICK);
      addBox(0.08, 0.12, 27, 0.6, 1.88, 33, BRICK);
      addBox(0.04, 0.04, 33, 0.7, 1.96, 36, COLOURS.darkWood);

      // Fire
      addBox(0.3, 0.64, 3, 0.44, 1.36, 6, COLOURS.darkWood);
      addTaperedBox(0.26, 0.64, 6, 0.48, 0.94, 6 + firstFlame, 0.09, '#ff9a3c');
      addTaperedBox(0.26, 1.06, 6, 0.48, 1.36, 6 + secondFlame, 0.09, '#ffc94d');

      // Things on the mantelpiece
      addBox(0.28, 0.3, 36, 0.4, 0.42, 43, COLOURS.cream);
      addBox(0.26, 1.46, 36, 0.44, 1.68, 41, COLOURS.teal);
    },
  },

  piano: {
    name: 'Piano',
    unlockPrice: 40,
    width: 1,
    depth: 2,
    build({ addBox }) {
      // Case and legs
      addBox(0.1, 0.08, 0, 0.46, 1.92, 32, PIANO_WOOD);
      addBox(0.08, 0.06, 32, 0.5, 1.94, 34, shadeColour(PIANO_WOOD, -0.2));
      addBox(0.46, 0.12, 13, 0.78, 1.88, 16, PIANO_WOOD);
      addBox(0.7, 0.14, 0, 0.76, 0.22, 13, PIANO_WOOD);
      addBox(0.7, 1.78, 0, 0.76, 1.86, 13, PIANO_WOOD);

      // Keys. Black ones are in groups of two and three.
      addBox(0.5, 0.18, 16, 0.76, 1.82, 17, '#fffdf6');

      for (const key of [0, 1, 3, 4, 5, 7, 8, 10, 11, 12]) {
        const start = 0.24 + key * 0.12;
        addBox(0.5, start, 17, 0.63, start + 0.06, 18, COLOURS.dark);
      }

      // Sheet music
      addBox(0.46, 0.72, 20, 0.49, 0.98, 28, '#fffdf6');
      addBox(0.46, 1.02, 20, 0.49, 1.28, 28, '#fffdf6');
    },
  },
};
