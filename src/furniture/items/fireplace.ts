import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

const BRICK = '#b5573f';
const STONE = '#8f8a99';

/** The height of each of the two flames in the fireplace, per frame. */
const FLAME_HEIGHTS = [
  [13, 9],
  [10, 14],
  [15, 11],
];

export default {
  name: 'Fireplace',
  category: 'lights',
  searchWords: 'light fire warm chimney',
  unlockPrice: 30,
  width: 1,
  depth: 2,
  frameCount: 3,
  framesPerSecond: 5,
  getLight: () => ({ z: 12, radius: 70, colour: '#ff9a3c', intensity: 0.9 }),
  build({ addBox, addTaperedBox }, _variant, frame) {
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
} satisfies SolidDefinition;
