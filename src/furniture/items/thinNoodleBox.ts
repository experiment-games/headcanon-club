import { NOODLES } from '../bowlContents';
import type { SolidDefinition } from '../definition';
import { addNoodleBox, NOODLE_STATION } from '../noodleShape';

export default {
  ...NOODLE_STATION,
  name: 'Thin noodles',
  build: (shapes) => addNoodleBox(shapes, NOODLES.thin.colour, 0.035),
} satisfies SolidDefinition;
