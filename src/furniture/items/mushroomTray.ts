import type { SolidDefinition } from '../definition';
import { addToppingTray, NOODLE_STATION } from '../noodleShape';

export default {
  ...NOODLE_STATION,
  name: 'Mushrooms',
  build: (shapes) => addToppingTray(shapes, 'mushroom'),
} satisfies SolidDefinition;
