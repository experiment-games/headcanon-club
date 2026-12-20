import { BOWL_STATE_COUNT, EMPTY_BOWL, getBowlContents } from '../bowlContents';
import type { SolidDefinition } from '../definition';
import { addBowl, addNoodleCounter, NOODLE_STATION } from '../noodleShape';

/** Clean bowls in a pile, next to the one that is being filled. */
const PILE = { x: 0.24, y: 0.76, count: 3, step: 2.5 };

export default {
  ...NOODLE_STATION,
  name: 'Noodle bowl',
  stateCount: BOWL_STATE_COUNT,
  build(shapes, state) {
    const { startShape, addBox } = shapes;
    addNoodleCounter(shapes);

    for (let i = 0; i < PILE.count; i++) {
      addBowl(shapes, { x: PILE.x, y: PILE.y, z: 18 + i * PILE.step }, EMPTY_BOWL);
    }

    // A mat under the bowl, with two sticks
    startShape();
    addBox(0.24, 0.08, 18, 0.82, 0.6, 18.6, '#d8a95c');
    startShape();
    addBox(0.76, 0.12, 18.6, 0.79, 0.56, 19.2, '#8a5230');
    addBowl(shapes, { x: 0.5, y: 0.34, z: 18 }, getBowlContents(state));
  },
} satisfies SolidDefinition;
