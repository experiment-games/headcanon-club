import type { FlatDefinition } from '../definition';

export default {
  name: 'Rug',
  category: 'decoration',
  searchWords: 'carpet floor',
  width: 3,
  depth: 2,
  isFlat: true,
  draw(floor) {
    floor.fill(0.08, '#f1e3c8');
    floor.fill(0.2, '#35508f');
    floor.fill(0.38, '#ee6a5b');
    floor.fill(0.46, '#35508f');
  },
} satisfies FlatDefinition;
