import { shadeColour } from '../../drawing/colour';
import type { SolidDefinition } from '../definition';
import { INVENTOR } from '../inventorShape';
import { PAINTS } from '../scrapShape';

const HUB = { x: 0.56, y: 0.5, z: 44 };
const VANE_COUNT = 4;
const FRAME_COUNT = 4;

/** A wheel of painted vanes on a pole, which turns slowly in the wind over the scrapyard. */
export default {
  category: 'scenery',
  isBuilding: true,
  width: 1,
  depth: 1,
  frameCount: FRAME_COUNT,
  framesPerSecond: 3,
  build({ startShape, addBox, addBall, addCylinder, turnParts }, _variant, frame) {
    startShape();
    addCylinder(0.5, 0.5, 0.24, 0, 3, INVENTOR.darkIron, { bevel: 0.05 });
    startShape();
    addCylinder(0.5, 0.5, 0.07, 3, HUB.z + 3, INVENTOR.copper);
    addCylinder(0.5, 0.5, 0.09, 14, 16, INVENTOR.brass);
    addCylinder(0.5, 0.5, 0.09, 30, 32, INVENTOR.brass);

    // A tail, which keeps it turned into the wind
    startShape();
    addBox(0.2, 0.48, HUB.z - 1, 0.5, 0.52, HUB.z + 1, INVENTOR.steel);
    startShape();
    addBox(0.08, 0.48, HUB.z - 4, 0.26, 0.52, HUB.z + 4, INVENTOR.red, { taper: [0.04, 0] });

    const angle = (frame * 360) / VANE_COUNT / FRAME_COUNT;

    for (let i = 0; i < VANE_COUNT; i++) {
      turnParts(HUB, { sideways: angle + (i * 360) / VANE_COUNT }, () => {
        startShape();
        addBox(HUB.x - 0.015, HUB.y - 0.03, HUB.z, HUB.x + 0.015, HUB.y + 0.03, HUB.z + 4, INVENTOR.steel);
        addBox(HUB.x - 0.02, HUB.y - 0.12, HUB.z + 4, HUB.x + 0.02, HUB.y + 0.12, HUB.z + 11, PAINTS[i], {
          taper: [0, -0.05],
        });
      });
    }

    startShape();
    addBall({ x: HUB.x + 0.04, y: HUB.y, z: HUB.z }, { x: 0.08, y: 0.09, z: 2 }, shadeColour(INVENTOR.brass, 0.1));
  },
} satisfies SolidDefinition;
