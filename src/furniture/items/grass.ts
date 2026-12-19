import { drawGrass } from '../../drawing/ground';
import type { FlatDefinition } from '../definition';

export default {
  name: 'Grass',
  category: 'garden',
  searchWords: 'lawn floor green rug',
  width: 1,
  depth: 1,
  isFlat: true,
  draw: drawGrass,
} satisfies FlatDefinition;
