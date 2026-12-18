import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

/** How high the two blobs in the lava lamp float, per frame. */
const BLOB_HEIGHTS = [
  [19, 27],
  [21, 25],
  [24, 22],
  [21, 25],
];

export default {
  name: 'Lava lamp',
  category: 'lights',
  searchWords: 'light',
  unlockPrice: 15,
  width: 1,
  depth: 1,
  frameCount: 4,
  framesPerSecond: 1.2,
  getLight: () => ({ z: 24, radius: 40, colour: '#c58bff', intensity: 0.6 }),
  build({ addBox, addTaperedBox, addGlass }, _variant, frame) {
    const [lowBlob, highBlob] = BLOB_HEIGHTS[frame];

    // Side table
    addBox(0.3, 0.3, 0, 0.7, 0.7, 2, COLOURS.darkWood);
    addBox(0.44, 0.44, 2, 0.56, 0.56, 11, COLOURS.darkWood);
    addBox(0.14, 0.14, 11, 0.86, 0.86, 13, COLOURS.wood);

    // Lamp, with blobs that float inside the glass
    addTaperedBox(0.34, 0.34, 13, 0.66, 0.66, 18, 0.06, COLOURS.metal);
    addBox(0.38, 0.38, 18, 0.62, 0.62, 32, { top: '#8a5bd6', left: '#7a4cc9', right: '#633ab0' });
    addBox(0.46, 0.46, lowBlob, 0.6, 0.6, lowBlob + 4, '#ff7ac8');
    addBox(0.42, 0.42, highBlob, 0.54, 0.54, highBlob + 3, '#ffa1d8');
    addGlass(0.38, 0.38, 18, 0.62, 0.62, 32, {
      top: '#b08cf0',
      left: 'rgba(160,120,255,.2)',
      right: 'rgba(110,70,210,.2)',
    });
    addTaperedBox(0.38, 0.38, 32, 0.62, 0.62, 36, 0.06, COLOURS.metal);
  },
} satisfies SolidDefinition;
