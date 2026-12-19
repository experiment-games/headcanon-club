import { drawGardenPath } from '../../drawing/ground';
import type { FlatDefinition } from '../definition';

export default {
  name: 'Garden path',
  category: 'garden',
  searchWords: 'stone floor road rug',
  width: 1,
  depth: 1,
  isFlat: true,
  draw: drawGardenPath,
} satisfies FlatDefinition;
