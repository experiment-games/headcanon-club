import { COLOURS } from '../../drawing/palette';
import { NEON } from '../cityShape';
import type { ShapeBuilder, SolidDefinition } from '../definition';

/** The headphones on the stand: where they hang, and their colours. */
const PAIRS = [
  { y: 0.36, z: 33, colour: '#b5abff' },
  { y: 0.82, z: 33, colour: '#ff9ac9' },
  { y: 1.28, z: 33, colour: '#8fe8d6' },
  { y: 1.72, z: 33, colour: '#ffe08a' },
];

function addHeadphones({ startShape, addBox, addBall }: ShapeBuilder, y: number, z: number, colour: string): void {
  startShape();
  addBox(0.44, y - 0.15, z, 0.56, y + 0.15, z + 2, COLOURS.dark, { bevel: 0.03 });
  addBox(0.45, y - 0.18, z - 6, 0.55, y - 0.14, z + 1, COLOURS.dark);
  addBox(0.45, y + 0.14, z - 6, 0.55, y + 0.18, z + 1, COLOURS.dark);

  for (const side of [-0.16, 0.16]) {
    startShape();
    addBall({ x: 0.52, y: y + side, z: z - 7 }, { x: 0.12, y: 0.07, z: 3.4 }, COLOURS.dark);
    addBall({ x: 0.56, y: y + side, z: z - 7 }, { x: 0.1, y: 0.06, z: 2.4 }, colour);
  }
}

export default {
  name: 'Headphone stand',
  category: 'scenery',
  width: 1,
  depth: 2,
  givesGarment: 'studioHeadphones',
  build(shapes) {
    const { startShape, addBox } = shapes;

    for (const y of [0.08, 1.92]) {
      startShape();
      addBox(0.2, y - 0.04, 0, 0.8, y + 0.04, 2, COLOURS.dark);
      addBox(0.47, y - 0.04, 2, 0.53, y + 0.04, 34, '#57527d');
    }

    startShape();
    addBox(0.46, 0.04, 30, 0.54, 1.96, 33, '#57527d');
    addBox(0.54, 0.1, 31, 0.55, 1.9, 32, NEON.pink, { isGlowing: true });
    PAIRS.forEach(({ y, z, colour }) => addHeadphones(shapes, y, z, colour));
  },
} satisfies SolidDefinition;
