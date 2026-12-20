import { drawGardenPath } from '../../drawing/ground';
import type { FlatDefinition } from '../definition';

export default {
  category: 'garden',
  width: 1,
  depth: 1,
  isFlat: true,
  draw: drawGardenPath,
} satisfies FlatDefinition;
