import type { SolidDefinition } from '../definition';
import { addToppingTray, NOODLE_STATION } from '../noodleShape';

export default {
  ...NOODLE_STATION,
  build: (shapes) => addToppingTray(shapes, 'fishCake'),
} satisfies SolidDefinition;
