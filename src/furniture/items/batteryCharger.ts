import type { SolidDefinition } from '../definition';
import { addFrontPlate, INVENTOR } from '../inventorShape';

/** The batteries on the shelf, and how full each of them is. */
const BATTERIES = [
  { y: 0.26, charge: 1 },
  { y: 0.5, charge: 0.6 },
  { y: 0.74, charge: 0.25 },
];

const BOLT = '#ffc94d';

/** The rows of pixels of a bolt of lightning: where each starts from its middle, and how wide it is. */
const BOLT_ROWS = [
  [0, -4, 2],
  [-1, -3, 2],
  [-2, -2, 4],
  [0, -1, 2],
  [-1, 0, 2],
  [-1, 1, 1],
];

/** Fills batteries. In state 1 it works. */
export default {
  name: 'Battery charger',
  category: 'work',
  searchWords: 'robot kennel power plug',
  width: 1,
  depth: 1,
  stateCount: 2,
  getLight: ({ state }) => ({ z: 26, radius: state ? 54 : 34, colour: '#8ff0b0', intensity: 0.6 }),
  build(shapes, isWorking) {
    const { startShape, addBox, addBall, addCylinder, addMark } = shapes;
    const glow = isWorking ? '#b9ffcf' : '#6fe08f';
    startShape();
    addBox(0.1, 0.06, 0, 0.9, 0.94, 3, INVENTOR.darkIron, { chamfer: 0.05 });
    startShape();
    addBox(0.14, 0.08, 3, 0.86, 0.92, 16, INVENTOR.teal, { chamfer: 0.05, bevel: 0.04 });

    // A bolt of lightning on the front and on the back
    for (const side of [-1, 1]) {
      const x = side > 0 ? 0.86 : 0.09;
      addFrontPlate(shapes, x, [0.24, 0.76], [5, 14], INVENTOR.darkIron);
      const surface = side > 0 ? x + 0.05 : x;

      for (const [left, top, width] of BOLT_ROWS) {
        addMark({ x: surface, y: 0.5, z: 10 }, width, 1, BOLT, [left, top]);
      }
    }

    // A bar on two posts, with a clamp for every battery and a lamp that is on while it works
    for (const y of [0.1, 0.84]) {
      startShape();
      addBox(0.44, y, 16, 0.56, y + 0.06, 41, INVENTOR.brass);
    }

    startShape();
    addBox(0.42, 0.06, 40, 0.58, 0.94, 43, INVENTOR.brass, { chamfer: 0.03, bevel: 0.03 });
    startShape();
    addCylinder(0.5, 0.5, 0.08, 43, 44.4, INVENTOR.darkIron);
    startShape();
    addBall({ x: 0.5, y: 0.5, z: 46 }, { x: 0.11, y: 0.11, z: 2.6 }, isWorking ? INVENTOR.lampOn : INVENTOR.lampOff);

    for (const { y, charge } of BATTERIES) {
      const level = isWorking ? 1 : charge;
      startShape();
      addCylinder(0.5, y, 0.13, 16, 33, INVENTOR.darkIron, { bevel: 0.03 });
      startShape();
      addCylinder(0.5, y, 0.135, 18, 18 + level * 12, glow, { isGlowing: true });
      startShape();
      addCylinder(0.5, y, 0.055, 33, 35.5, INVENTOR.paleBrass);
      startShape();
      addBox(0.47, y - 0.03, 35.5, 0.53, y + 0.03, 40, INVENTOR.copper);
    }
  },
} satisfies SolidDefinition;
