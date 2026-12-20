import { NOODLES } from '../bowlContents';
import type { SolidDefinition } from '../definition';
import { addNoodleBox, NOODLE_STATION } from '../noodleShape';

export default {
  ...NOODLE_STATION,
  name: 'Thick noodles',
  build: (shapes) => addNoodleBox(shapes, NOODLES.thick.colour, 0.06),
} satisfies SolidDefinition;
