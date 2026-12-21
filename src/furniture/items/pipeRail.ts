import { addPole } from '../beamShape';
import type { ShapeBuilder, SolidDefinition } from '../definition';
import { addGauge, INVENTOR } from '../inventorShape';

const MIDDLE = 0.5;
const TOP = 8;
const POSTS = [0.2, 0.8];

/** A wheel to turn, on top of the pipe. */
function addValve({ startShape, addCylinder }: ShapeBuilder): void {
  startShape();
  addCylinder(MIDDLE, 0.5, 0.04, TOP, TOP + 2.5, INVENTOR.darkIron);
  startShape();
  addCylinder(MIDDLE, 0.5, 0.17, TOP + 2.5, TOP + 4, INVENTOR.red, { bevel: 0.04 });
  startShape();
  addCylinder(MIDDLE, 0.5, 0.06, TOP + 4, TOP + 4.6, INVENTOR.paleBrass);
}

/** A can that someone left on a post. */
function addCan({ startShape, addCylinder }: ShapeBuilder): void {
  startShape();
  addCylinder(MIDDLE, POSTS[0], 0.09, TOP + 1, TOP + 5, INVENTOR.teal, { bevel: 0.03 });
  addCylinder(MIDDLE, POSTS[0], 0.095, TOP + 2.4, TOP + 3.4, INVENTOR.cream);
}

/** A low rail of two pipes, which nobody is hidden behind. Its states have a valve, a dial or a can on it. */
export default {
  category: 'scenery',
  width: 1,
  depth: 1,
  stateCount: 4,
  build(shapes, variant) {
    const { startShape, addCylinder } = shapes;

    for (const y of POSTS) {
      startShape();
      addCylinder(MIDDLE, y, 0.1, 0, 1.5, INVENTOR.darkIron);
      addCylinder(MIDDLE, y, 0.06, 1.5, TOP + 1, INVENTOR.iron);
      startShape();
      addCylinder(MIDDLE, y, 0.08, TOP + 1, TOP + 2, INVENTOR.brass, { bevel: 0.03 });
    }

    // The pipes go on to the edges, so that rails next to each other are one
    startShape();
    addPole(
      shapes,
      [
        { x: MIDDLE, y: 0, z: TOP - 1.5 },
        { x: MIDDLE, y: 1, z: TOP - 1.5 },
      ],
      0.065,
      INVENTOR.copper,
    );
    startShape();
    addPole(
      shapes,
      [
        { x: MIDDLE, y: 0, z: 3 },
        { x: MIDDLE, y: 1, z: 3 },
      ],
      0.045,
      INVENTOR.steel,
    );

    if (variant === 1) {
      addValve(shapes);
    } else if (variant === 2) {
      addGauge(shapes, { x: MIDDLE + 0.08, y: 0.5, z: TOP + 2.5 }, 0.13, 0.3);
    } else if (variant === 3) {
      addCan(shapes);
    }
  },
} satisfies SolidDefinition;
