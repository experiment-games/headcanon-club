import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';
import { addRing } from '../ringShape';

const WATER = '#58bfe8';

/** Where a ripple is on the water, per frame. */
const RIPPLES = [
  [0.4, 0.55],
  [0.5, 0.42],
  [0.6, 0.56],
];

export default {
  name: 'Rain barrel',
  category: 'garden',
  searchWords: 'water tap',
  width: 1,
  depth: 1,
  frameCount: RIPPLES.length,
  framesPerSecond: 1.5,
  build(shapes, _variant, frame) {
    const { startShape, addCylinder, addBox, addMark } = shapes;
    const [rippleX, rippleY] = RIPPLES[frame];

    // Wood that is widest in the middle, with metal hoops around it
    startShape();
    addCylinder(0.48, 0.5, 0.3, 0, 13, COLOURS.wood, { taper: -0.06 });
    addCylinder(0.48, 0.5, 0.36, 13, 25, COLOURS.wood, { taper: 0.05 });

    for (const [bottom, radius] of [
      [4, 0.335],
      [18, 0.36],
    ]) {
      startShape();
      addCylinder(0.48, 0.5, radius, bottom, bottom + 2, COLOURS.metal);
    }

    // Open top with water
    startShape();
    addCylinder(0.48, 0.5, 0.29, 24, 25.5, WATER);
    addMark({ x: rippleX, y: rippleY, z: 25.5 }, 4, 1, shadeColour(WATER, 0.5));
    addMark({ x: rippleY, y: rippleX, z: 25.5 }, 2, 1, shadeColour(WATER, 0.3));
    startShape();
    addRing(
      shapes,
      { x: 0.48, y: 0.5, z: 24 },
      { radius: 0.34, thickness: 0.06, height: 3, segments: 16 },
      shadeColour(COLOURS.wood, 0.1),
    );

    // Tap
    startShape();
    addBox(0.8, 0.47, 9, 0.94, 0.53, 11, COLOURS.mustard);
    addBox(0.89, 0.47, 7, 0.94, 0.53, 9, COLOURS.mustard);
    addBox(0.84, 0.42, 12, 0.89, 0.58, 13, COLOURS.coral);
  },
} satisfies SolidDefinition;
