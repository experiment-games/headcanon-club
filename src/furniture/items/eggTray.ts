import type { SolidDefinition } from '../definition';
import { addToppingTray, NOODLE_STATION } from '../noodleShape';

export default {
  ...NOODLE_STATION,
  name: 'Sliced eggs',
  build: (shapes) => addToppingTray(shapes, 'egg'),
} satisfies SolidDefinition;
