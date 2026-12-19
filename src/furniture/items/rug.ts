import type { FlatDefinition } from '../definition';

export default {
  name: 'Rug',
  category: 'decoration',
  searchWords: 'carpet floor',
  width: 3,
  depth: 2,
  isFlat: true,
  draw(floor) {
    floor.fill(0.06, '#c9b58f');
    floor.fill(0.1, '#f1e3c8');
    floor.fill(0.2, '#2a4076');
    floor.fill(0.24, '#35508f');
    floor.fill(0.38, '#ffc94d');
    floor.fill(0.42, '#ee6a5b');
    floor.fill(0.54, '#f58a7c');
    floor.fill(0.62, '#35508f');
    floor.fill(0.8, '#f1e3c8');
  },
} satisfies FlatDefinition;
