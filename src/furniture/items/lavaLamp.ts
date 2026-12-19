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
  build({ startShape, addCylinder, addHollowBox, addGlass, addBall }, _variant, frame) {
    const [lowBlob, highBlob] = BLOB_HEIGHTS[frame];
    const glassShape = { chamfer: 0.07 };

    // Side table
    startShape();
    addCylinder(0.5, 0.5, 0.22, 0, 2, COLOURS.darkWood, { bevel: 0.04 });
    startShape();
    addCylinder(0.5, 0.5, 0.07, 2, 11, COLOURS.darkWood);
    startShape();
    addCylinder(0.5, 0.5, 0.39, 11, 13, COLOURS.wood, { bevel: 0.03 });

    // Lamp, with blobs that float inside the glass
    startShape();
    addCylinder(0.5, 0.5, 0.18, 13, 18, COLOURS.metal, { taper: 0.05 });
    startShape();
    addHollowBox(0.37, 0.37, 18, 0.63, 0.63, 33, '#6a3fb8', glassShape);
    startShape();
    addBall({ x: 0.52, y: 0.52, z: lowBlob + 2 }, { x: 0.09, y: 0.09, z: 2.6 }, '#ff7ac8');
    startShape();
    addBall({ x: 0.48, y: 0.48, z: highBlob + 2 }, { x: 0.07, y: 0.07, z: 2 }, '#ffa1d8');
    startShape();
    addGlass(0.37, 0.37, 18, 0.63, 0.63, 33, '#a078ff', 0.22, glassShape);
    startShape();
    addCylinder(0.5, 0.5, 0.15, 33, 37, COLOURS.metal, { taper: 0.07 });
  },
} satisfies SolidDefinition;
