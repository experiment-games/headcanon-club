import { shadeColour } from '../../drawing/colour';
import type { SolidDefinition } from '../definition';

const BEANBAG = '#7b6cf6';

export default {
  name: 'Beanbag',
  category: 'seats',
  searchWords: 'comfy seat chair pouf',
  unlockPrice: 5,
  width: 1,
  depth: 1,
  seats: [[0, 0]],
  seatHeight: 8,
  build({ addBox, addTaperedBox }) {
    // Layers that get wider and narrower again, to look soft
    addBox(0.16, 0.16, 0, 0.84, 0.84, 2, shadeColour(BEANBAG, -0.12));
    addTaperedBox(0.06, 0.06, 2, 0.94, 0.94, 8, 0.1, BEANBAG);
    addBox(0.12, 0.18, 8, 0.36, 0.82, 13, shadeColour(BEANBAG, 0.06), 'back');
    addBox(0.16, 0.26, 13, 0.32, 0.74, 16, shadeColour(BEANBAG, 0.12), 'back');
  },
} satisfies SolidDefinition;
