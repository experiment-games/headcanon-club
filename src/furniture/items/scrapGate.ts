import { shadeColour } from '../../drawing/colour';
import type { ShapeBuilder, SolidDefinition } from '../definition';
import { addCog, INVENTOR } from '../inventorShape';

const LENGTH = 3;
const MIDDLE = 0.5;
const POSTS = [0.2, LENGTH - 0.2];
const BEAM_BOTTOM = 7;
const BEAM_TOP = 11;
const STRIPE_COUNT = 10;

/** A post with a lamp on it, which shows from afar that the way is closed. */
function addPost({ startShape, addBall, addCylinder, addMark }: ShapeBuilder, y: number): void {
  startShape();
  addCylinder(MIDDLE, y, 0.19, 0, 2.5, INVENTOR.darkIron, { bevel: 0.04 });
  startShape();
  addCylinder(MIDDLE, y, 0.12, 2.5, 15, INVENTOR.teal);
  addCylinder(MIDDLE, y, 0.135, 4, 5.5, INVENTOR.brass);
  addCylinder(MIDDLE, y, 0.135, 12.5, 14, INVENTOR.brass);
  startShape();
  addCylinder(MIDDLE, y, 0.15, 15, 16.5, INVENTOR.darkBrass, { bevel: 0.03 });
  startShape();
  addBall({ x: MIDDLE, y, z: 18.6 }, { x: 0.11, y: 0.11, z: 2.4 }, INVENTOR.lampOn);
  addMark({ x: MIDDLE + 0.11, y, z: 19.4 }, 1, 1, '#ffffff', [-1, -1]);
}

/** A gate across a way through the scrapyard: a beam with stripes between two posts, locked with a large cog. */
export default {
  category: 'scenery',
  isBuilding: true,
  width: 1,
  depth: LENGTH,
  build(shapes) {
    const { startShape, addBox } = shapes;
    const [start, end] = POSTS;
    const stripe = (end - start) / STRIPE_COUNT;

    startShape();
    addBox(MIDDLE - 0.04, start, 2.5, MIDDLE + 0.04, end, 4.5, INVENTOR.iron);
    startShape();

    for (let i = 0; i < STRIPE_COUNT; i++) {
      const colour = i % 2 ? INVENTOR.cream : INVENTOR.red;
      addBox(MIDDLE - 0.06, start + i * stripe, BEAM_BOTTOM, MIDDLE + 0.06, start + (i + 1) * stripe, BEAM_TOP, colour);
    }

    addBox(MIDDLE - 0.07, start, BEAM_TOP, MIDDLE + 0.07, end, BEAM_TOP + 1, shadeColour(INVENTOR.brass, -0.1));
    POSTS.forEach((y) => addPost(shapes, y));
    addCog(
      shapes,
      { x: MIDDLE, y: LENGTH / 2, z: 9.5 },
      { radius: 0.36, thickness: 0.22, toothCount: 9, colour: INVENTOR.brass, angle: 10, isTwoSided: true },
    );
  },
} satisfies SolidDefinition;
