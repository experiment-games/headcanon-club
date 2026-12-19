import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

const GLASS = '#bfe3f2';
const SHINE = '#eefaff';

export default {
  name: 'Mirror',
  category: 'decoration',
  searchWords: 'glass dressing standing',
  width: 1,
  depth: 1,
  build({ startShape, addBox, addMark }) {
    for (const y of [0.16, 0.78]) {
      startShape();
      addBox(0.25, y, 0, 0.75, y + 0.06, 3, COLOURS.darkWood);
      addBox(0.46, y, 3, 0.54, y + 0.06, 24, COLOURS.darkWood);
    }

    startShape();
    addBox(0.45, 0.22, 5, 0.55, 0.78, 44, COLOURS.wood, { bevel: 0.03 });
    startShape();
    addBox(0.55, 0.28, 8, 0.57, 0.72, 41, GLASS);

    for (const [y, z] of [
      [0.6, 34],
      [0.52, 31],
      [0.6, 28],
      [0.42, 15],
    ]) {
      addMark({ x: 0.57, y, z }, 2, 2, SHINE);
    }
  },
} satisfies SolidDefinition;
