import { NEON } from '../cityShape';
import type { ShapeBuilder, SolidDefinition } from '../definition';

const FRAME = '#34324f';

/** The shoes on the rack: where they stand, and their colours. */
const SKATES = [
  { y: 0.36, z: 9, colour: '#e2559a' },
  { y: 0.82, z: 9, colour: '#4fd1b8' },
  { y: 1.28, z: 9, colour: '#f6efe2' },
  { y: 1.72, z: 9, colour: '#7b6cf6' },
  { y: 0.36, z: 25, colour: '#ffc94d' },
  { y: 0.82, z: 25, colour: '#ee5a5a' },
  { y: 1.28, z: 25, colour: '#3f7fe0' },
  { y: 1.72, z: 25, colour: '#6cc873' },
];

function addBoot({ startShape, addBox }: ShapeBuilder, y: number, z: number, colour: string): void {
  startShape();

  for (const x of [0.32, 0.6]) {
    addBox(x, y - 0.09, z, x + 0.12, y + 0.09, z + 2, NEON.cyan, { isGlowing: true });
  }

  startShape();
  addBox(0.28, y - 0.1, z + 2, 0.76, y + 0.1, z + 5, colour, { chamfer: 0.04, bevel: 0.03 });
  addBox(0.28, y - 0.1, z + 5, 0.54, y + 0.1, z + 10, colour, { chamfer: 0.04 });
  addBox(0.27, y - 0.11, z + 9, 0.55, y + 0.11, z + 11, '#fffdf6', { chamfer: 0.04 });
}

export default {
  name: 'Rack of skates',
  category: 'scenery',
  searchWords: 'roller wheels trick',
  givesThing: 'skates',
  width: 1,
  depth: 2,
  getLight: () => ({ z: 30, position: [0.8, 1], radius: 52, colour: NEON.cyan, intensity: 0.5 }),
  build(shapes) {
    const { startShape, addBox } = shapes;

    for (const y of [0.06, 1.88]) {
      startShape();
      addBox(0.16, y, 0, 0.82, y + 0.06, 44, FRAME);
    }

    startShape();
    addBox(0.14, 0.06, 0, 0.2, 1.94, 44, '#4a4770');

    for (const z of [6, 22]) {
      startShape();
      addBox(0.18, 0.12, z, 0.84, 1.88, z + 3, FRAME);
      addBox(0.84, 0.12, z + 1, 0.86, 1.88, z + 2, NEON.pink, { isGlowing: true });
    }

    startShape();
    addBox(0.12, 0.02, 43, 0.88, 1.98, 47, FRAME, { bevel: 0.03 });
    addBox(0.88, 0.08, 44, 0.9, 1.92, 46, NEON.cyan, { isGlowing: true });
    SKATES.forEach(({ y, z, colour }) => addBoot(shapes, y, z, colour));
  },
} satisfies SolidDefinition;
