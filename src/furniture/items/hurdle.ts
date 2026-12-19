import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

const WHITE = '#fffdf6';
const RED = '#e4503f';
const STRIPE_COUNT = 5;
const STRIPE_WIDTH = 0.92 / STRIPE_COUNT;

export default {
  name: 'Hurdle',
  category: 'sport',
  searchWords: 'jump run race track',
  width: 1,
  depth: 1,
  build({ startShape, addBox }) {
    for (const y of [0.1, 0.84]) {
      startShape();
      addBox(0.26, y, 0, 0.74, y + 0.06, 2, COLOURS.navy, { bevel: 0.015 });
      startShape();
      addBox(0.47, y, 2, 0.53, y + 0.06, 9, COLOURS.metal);
    }

    // Striped bar
    startShape();

    for (let i = 0; i < STRIPE_COUNT; i++) {
      const start = 0.04 + i * STRIPE_WIDTH;
      addBox(0.46, start, 8, 0.54, start + STRIPE_WIDTH, 12, i % 2 ? WHITE : RED);
    }
  },
} satisfies SolidDefinition;
