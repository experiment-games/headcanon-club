import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

const CASING = '#e9edf6';
const WATER = '#62c4ea';

/** Where the air bubble is in the bottle, per frame. In the last ones, there is none. */
const BUBBLE_HEIGHTS = [32, 35, 38, 41, null, null];

export default {
  name: 'Water cooler',
  category: 'sport',
  searchWords: 'drink bottle office',
  width: 1,
  depth: 1,
  frameCount: BUBBLE_HEIGHTS.length,
  framesPerSecond: 3,
  build({ startShape, addBox, addCylinder, addHollowBox, addGlass, addBall, addMark }, _variant, frame) {
    const bubbleHeight = BUBBLE_HEIGHTS[frame];
    const bottle = { chamfer: 0.12 };

    startShape();
    addBox(0.24, 0.22, 0, 0.76, 0.78, 2, COLOURS.dark);
    startShape();
    addBox(0.22, 0.2, 2, 0.78, 0.8, 27, CASING, { chamfer: 0.04, bevel: 0.03 });

    // Cold and warm tap above a tray
    startShape();
    addBox(0.78, 0.28, 14, 0.8, 0.72, 24, shadeColour(CASING, -0.35));
    addMark({ x: 0.8, y: 0.4, z: 21 }, 2, 3, '#5ca9ee');
    addMark({ x: 0.8, y: 0.6, z: 21 }, 2, 3, '#ee6a5b');
    startShape();
    addBox(0.78, 0.28, 12, 0.92, 0.72, 14, COLOURS.metal, { bevel: 0.02 });

    // Cup
    startShape();
    addCylinder(0.85, 0.42, 0.055, 14, 17, '#fffdf6', { taper: -0.015 });

    // Bottle
    startShape();
    addCylinder(0.5, 0.5, 0.15, 27, 30, shadeColour(WATER, -0.15));
    startShape();
    addHollowBox(0.28, 0.28, 30, 0.72, 0.72, 46, shadeColour(WATER, -0.08), bottle);

    if (bubbleHeight !== null) {
      startShape();
      addBall({ x: 0.54, y: 0.54, z: bubbleHeight }, { x: 0.05, y: 0.05, z: 1.4 }, '#f2fcff');
    }

    startShape();
    addGlass(0.28, 0.28, 30, 0.72, 0.72, 42, WATER, 0.5, bottle);
    startShape();
    addGlass(0.28, 0.28, 42, 0.72, 0.72, 46, '#dff5fd', 0.5, bottle);
    startShape();
    addCylinder(0.5, 0.5, 0.2, 46, 48, '#4a94cf', { bevel: 0.05 });
  },
} satisfies SolidDefinition;
