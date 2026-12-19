import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import { FRUIT_COLOURS } from '../blenderContents';
import { addCounter, BAMBOO } from '../counterShape';
import { addCrate } from '../crateShape';
import type { SolidDefinition } from '../definition';

/** Where every strawberry lies: the upper ones on top of the others. */
const STRAWBERRIES = [
  { x: 0.3, y: 0.28, z: 23 },
  { x: 0.3, y: 0.52, z: 23 },
  { x: 0.3, y: 0.74, z: 23 },
  { x: 0.56, y: 0.26, z: 23 },
  { x: 0.56, y: 0.5, z: 23 },
  { x: 0.56, y: 0.74, z: 23 },
  { x: 0.42, y: 0.38, z: 27 },
  { x: 0.44, y: 0.64, z: 27 },
];

export default {
  name: 'Strawberries',
  category: 'work',
  searchWords: 'juice bar fruit red drink pirate',
  width: 1,
  depth: 1,
  isCounter: true,
  build(shapes) {
    const { startShape, addBall, addBox, addMark } = shapes;
    addCounter(shapes, BAMBOO);
    addCrate(shapes);

    STRAWBERRIES.forEach(({ x, y, z }, i) => {
      const red = shadeColour(FRUIT_COLOURS.strawberry, (i % 3) * 0.06 - 0.06);
      startShape();
      addBall({ x, y, z }, { x: 0.12, y: 0.12, z: 3.4 }, red);
      addMark({ x: x + 0.1, y: y - 0.03, z }, 1, 1, '#ffd98a');
      addMark({ x: x + 0.1, y: y + 0.05, z: z + 1 }, 1, 1, '#ffd98a');
      startShape();
      addBox(x - 0.06, y - 0.06, z + 2.6, x + 0.06, y + 0.06, z + 4, COLOURS.leaf, { taper: 0.03 });
    });
  },
} satisfies SolidDefinition;
