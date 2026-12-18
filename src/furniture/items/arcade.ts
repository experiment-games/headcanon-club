import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

export default {
  name: 'Arcade',
  category: 'fun',
  searchWords: 'game machine play',
  width: 1,
  depth: 1,
  frameCount: 2,
  framesPerSecond: 2,
  getLight: () => ({ z: 24, radius: 38, colour: '#5ef2ff', intensity: 0.55 }),
  build({ addBox }, _variant, frame) {
    addBox(0.14, 0.14, 0, 0.78, 0.86, 34, COLOURS.plum);
    addBox(0.78, 0.24, 18, 0.82, 0.76, 31, frame ? '#5ef2ff' : '#9bffd9');
    addBox(0.78, 0.2, 11, 0.96, 0.8, 14, COLOURS.dark);
    addBox(0.84, 0.34, 14, 0.9, 0.4, 17, COLOURS.coral);
    addBox(0.14, 0.14, 34, 0.78, 0.86, 39, COLOURS.mustard);
  },
} satisfies SolidDefinition;
