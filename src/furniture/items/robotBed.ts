import type { SolidDefinition } from '../definition';
import { addCog, INVENTOR } from '../inventorShape';

const PAD = '#3f9c95';

/** The rows of pixels of the bolt: where each starts from its middle, and how wide it is. */
const BOLT_ROWS = [
  [0, -3, 2],
  [-1, -2, 2],
  [-2, -1, 4],
  [0, 0, 2],
  [-1, 1, 2],
];

/** A bed where little robots like to rest. */
export default {
  name: 'Robot bed',
  category: 'pets',
  searchWords: 'kennel charge pad sleep dusty vacuum',
  isPetSpot: true,
  blockedTiles: [],
  width: 1,
  depth: 1,
  build(shapes) {
    const { startShape, addBox, addBall, addCylinder, addMark } = shapes;
    startShape();
    addBox(0.06, 0.06, 0, 0.94, 0.94, 2, INVENTOR.darkIron, { chamfer: 0.16 });
    startShape();
    addBox(0.12, 0.12, 2, 0.88, 0.88, 3.4, PAD, { chamfer: 0.14 });

    // A bolt of lightning, because robots fill up while they rest
    for (const [left, top, width] of BOLT_ROWS) {
      addMark({ x: 0.6, y: 0.5, z: 3.4 }, width, 1, INVENTOR.lampOn, [left, top]);
    }

    startShape();
    addBox(0.17, 0.3, 3.4, 0.34, 0.7, 5.4, INVENTOR.cream, { chamfer: 0.04, bevel: 0.03 });

    // The head of the bed is made of pipes, so that the robot in it can be seen from behind
    for (const y of [0.16, 0.84]) {
      startShape('back');
      addCylinder(0.11, y, 0.05, 0, 17, INVENTOR.copper);
      startShape('back');
      addBall({ x: 0.11, y, z: 18.6 }, { x: 0.075, y: 0.075, z: 2 }, INVENTOR.paleBrass);
    }

    startShape('back');

    for (const z of [8, 14]) {
      addBox(0.09, 0.16, z, 0.13, 0.84, z + 1.6, INVENTOR.copper);
    }

    addCog(
      { ...shapes, startShape: () => startShape('back') },
      { x: 0.11, y: 0.5, z: 11.8 },
      { radius: 0.15, thickness: 0.06, toothCount: 7, colour: INVENTOR.brass, isTwoSided: true },
    );

    // Two low knobs at the foot of the bed
    for (const y of [0.16, 0.84]) {
      startShape('front');
      addCylinder(0.89, y, 0.05, 0, 5, INVENTOR.copper);
      startShape('front');
      addBall({ x: 0.89, y, z: 6.4 }, { x: 0.07, y: 0.07, z: 1.8 }, INVENTOR.paleBrass);
    }
  },
} satisfies SolidDefinition;
