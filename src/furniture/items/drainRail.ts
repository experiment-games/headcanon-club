import type { ShapeBuilder, SolidDefinition } from '../definition';
import { DRAIN } from '../drainShape';
import { addRailPost, addRails, RAIL } from '../railShape';

/** A lifebuoy that hangs on the side of the railing that looks to +x. */
function addLifebuoy({ startShape, addCylinder, addMark, turnParts }: ShapeBuilder): void {
  const middle = { x: RAIL.middle + 0.07, y: 0.5, z: RAIL.top - 4 };
  turnParts(middle, { forward: -90 }, () => {
    startShape();
    addCylinder(middle.x, middle.y, 0.22, middle.z - 1, middle.z + 1, '#ff7a4a');
    startShape();
    addCylinder(middle.x, middle.y, 0.11, middle.z - 1.2, middle.z + 1.2, DRAIN.hole);
  });
  addMark({ x: middle.x + 0.06, y: 0.3, z: middle.z }, 1, 2, '#fffdf6');
  addMark({ x: middle.x + 0.06, y: 0.7, z: middle.z }, 1, 2, '#fffdf6');
}

/**
 * A low railing of iron along the water of the storm drains, with a tube of light under its top. Nobody is hidden behind
 * it. In state 1, a lifebuoy hangs on it.
 */
export default {
  category: 'scenery',
  width: 1,
  depth: 1,
  stateCount: 2,
  build(shapes, variant) {
    addRailPost(shapes, 0.5);
    // The rails go on to the edges, so that railings next to each other are one
    addRails(shapes, { start: 0, end: 1, isAlongX: false });

    if (variant === 1) {
      addLifebuoy(shapes);
    }
  },
} satisfies SolidDefinition;
