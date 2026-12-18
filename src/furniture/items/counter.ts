import { addCounter } from '../counterShape';
import type { SolidDefinition } from '../definition';

export default {
  name: 'Bar counter',
  category: 'work',
  searchWords: 'cafe',
  width: 1,
  depth: 1,
  build({ addBox }) {
    addCounter(addBox);
  },
} satisfies SolidDefinition;
