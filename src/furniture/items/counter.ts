import { addCounter } from '../counterShape';
import type { SolidDefinition } from '../definition';

export default {
  category: 'work',
  width: 1,
  depth: 1,
  build: (shapes) => addCounter(shapes),
} satisfies SolidDefinition;
