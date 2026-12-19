import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';
import { addRing } from '../ringShape';

const WICKER = '#d3a262';
const BAND_COUNT = 5;

export default {
  name: 'Toy basket',
  category: 'pets',
  searchWords: 'animal ball play cat dog',
  width: 1,
  depth: 1,
  build(shapes) {
    const { startShape, addCylinder, addBall, addBox, addMark, turnParts } = shapes;

    // Woven bands that get wider towards the top
    for (let i = 0; i < BAND_COUNT; i++) {
      startShape();
      addCylinder(0.5, 0.5, 0.31 + i * 0.015, i * 2.4, i * 2.4 + 2.4, shadeColour(WICKER, i % 2 ? -0.12 : 0.04), {
        taper: -0.015,
      });
    }

    startShape();
    addCylinder(0.5, 0.5, 0.33, 11.5, 12.2, shadeColour(WICKER, -0.5));
    startShape();
    addRing(
      shapes,
      { x: 0.5, y: 0.5, z: 11 },
      { radius: 0.42, thickness: 0.08, height: 3, segments: 16 },
      shadeColour(WICKER, 0.16),
    );

    // Tennis ball, striped ball and a ball of wool
    startShape();
    addBall({ x: 0.64, y: 0.4, z: 15 }, { x: 0.14, y: 0.14, z: 3.4 }, '#cfe34a');
    addMark({ x: 0.74, y: 0.48, z: 15.5 }, 4, 1, '#fffdf6');
    startShape();
    addBall({ x: 0.36, y: 0.34, z: 16 }, { x: 0.16, y: 0.16, z: 4 }, '#f2637e');
    addMark({ x: 0.46, y: 0.44, z: 17 }, 5, 1, '#f9b3c1');
    startShape();
    addBall({ x: 0.5, y: 0.66, z: 15.5 }, { x: 0.16, y: 0.16, z: 3.8 }, '#5c8fd6');
    addMark({ x: 0.6, y: 0.76, z: 17 }, 4, 1, '#a9c8ee');
    addMark({ x: 0.6, y: 0.76, z: 15 }, 4, 1, '#a9c8ee');

    // Bone that sticks out at the back
    startShape();
    turnParts({ x: 0.3, y: 0.56, z: 13 }, { sideways: -24 }, () => {
      addBox(0.27, 0.53, 13, 0.33, 0.59, 23, COLOURS.cream);
      addBox(0.25, 0.48, 22, 0.35, 0.64, 25, COLOURS.cream, { chamfer: 0.03 });
    });
  },
} satisfies SolidDefinition;
