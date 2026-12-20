import { shadeColour } from '../../drawing/colour';
import type { SolidDefinition } from '../definition';
import { ON_OFF_SWITCH } from '../interactions';
import { INVENTOR } from '../inventorShape';

const HUB = { x: 0.56, y: 0.5, z: 25 };
const RING_PARTS = 16;
const BLADE_COUNT = 4;
const FRAME_COUNT = 3;
const BLUE = '#4aa9d8';

export default {
  name: 'Big fan',
  category: 'machines',
  searchWords: 'wire spark wind air cool blow',
  width: 1,
  depth: 1,
  stateCount: 2,
  frameCount: FRAME_COUNT,
  framesPerSecond: 9,
  interaction: ON_OFF_SWITCH,
  build({ startShape, addBox, addCylinder, addBall, turnParts }, isOn, frame) {
    startShape();
    addCylinder(0.46, 0.5, 0.3, 0, 3, INVENTOR.darkIron, { bevel: 0.05 });
    startShape();
    addCylinder(0.46, 0.5, 0.06, 3, 18, INVENTOR.steel);
    startShape();
    addBox(0.3, 0.38, 20, 0.5, 0.62, 30, BLUE, { chamfer: 0.06, bevel: 0.04 });
    startShape();

    for (let i = 0; i < RING_PARTS; i++) {
      turnParts(HUB, { sideways: (i * 360) / RING_PARTS }, () =>
        addBox(HUB.x - 0.06, HUB.y - 0.11, HUB.z + 10, HUB.x + 0.06, HUB.y + 0.11, HUB.z + 12, INVENTOR.brass),
      );
    }

    const angle = isOn ? (frame * 360) / BLADE_COUNT / FRAME_COUNT : 20;

    for (let i = 0; i < BLADE_COUNT; i++) {
      turnParts(HUB, { sideways: angle + (i * 360) / BLADE_COUNT }, () => {
        startShape();
        addBox(HUB.x - 0.02, HUB.y - 0.1, HUB.z + 1, HUB.x + 0.02, HUB.y + 0.1, HUB.z + 9, shadeColour(BLUE, 0.45), {
          taper: [0, -0.04],
        });
      });
    }

    startShape();
    addBall({ x: HUB.x + 0.04, y: HUB.y, z: HUB.z }, { x: 0.08, y: 0.1, z: 2.2 }, INVENTOR.red);
  },
} satisfies SolidDefinition;
