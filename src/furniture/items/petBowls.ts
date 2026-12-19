import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';
import { addRing } from '../ringShape';

const BOWLS = [
  { x: 0.52, y: 0.28, colour: '#5c8fd6', content: '#8fdcf5' },
  { x: 0.52, y: 0.74, colour: COLOURS.coral, content: '#a8683a' },
];

export default {
  name: 'Pet bowls',
  category: 'pets',
  searchWords: 'animal food water cat dog',
  width: 1,
  depth: 1,
  build(shapes) {
    const { startShape, addBox, addCylinder, addMark } = shapes;
    startShape();
    addBox(0.2, 0.04, 0, 0.84, 0.98, 1, '#f4e6c6', { chamfer: 0.08 });

    for (const { x, y, colour, content } of BOWLS) {
      startShape();
      addCylinder(x, y, 0.23, 1, 3.5, colour, { taper: 0.03 });
      startShape();
      addCylinder(x, y, 0.16, 3, 4, content);
      addMark({ x: x + 0.02, y: y + 0.02, z: 4 }, 2, 1, '#fffdf6');
      startShape();
      addRing(shapes, { x, y, z: 3 }, { radius: 0.21, thickness: 0.05, height: 1.5, segments: 16 }, colour);
    }
  },
} satisfies SolidDefinition;
