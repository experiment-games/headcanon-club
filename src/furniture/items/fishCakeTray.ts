import type { SolidDefinition } from '../definition';
import { addToppingTray, NOODLE_STATION } from '../noodleShape';

export default {
  ...NOODLE_STATION,
  name: 'Fish cakes',
  build: (shapes) => addToppingTray(shapes, 'fishCake'),
} satisfies SolidDefinition;
