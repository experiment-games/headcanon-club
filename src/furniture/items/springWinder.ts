import type { SolidDefinition } from '../definition';
import { addCog, INVENTOR } from '../inventorShape';
import { addSpring } from '../springShape';

const FRAME_COUNT = 4;
const WOOD = '#8a5230';
const LIGHT_WOOD = '#c98a4f';
const COIL = '#dfe5f4';

/** The pin that a spring is wound around, and the middle of the wheel that turns it. */
const PIN = { x: 0.6, y: 0.3 };
const WHEEL = { x: 0.28, y: 0.72, z: 32 };

/** Winds wire into springs. In state 1 it works. */
export default {
  name: 'Spring winder',
  category: 'work',
  searchWords: 'repair shop machine coil',
  width: 1,
  depth: 1,
  stateCount: 2,
  frameCount: FRAME_COUNT,
  framesPerSecond: 7,
  build(shapes, isWorking, frame) {
    const { startShape, addBox, addBall, addCylinder, turnParts } = shapes;
    const turn = isWorking ? frame * 10 : 0;

    for (const x of [0.12, 0.78]) {
      for (const y of [0.08, 0.82]) {
        startShape();
        addBox(x, y, 0, x + 0.1, y + 0.1, 15, INVENTOR.iron);
      }
    }

    // The reel that the wire comes from, on a shelf under the bench
    startShape();
    addBox(0.14, 0.1, 4, 0.86, 0.9, 6, WOOD);
    const reel = { x: 0.5, y: 0.5, z: 11 };
    turnParts(reel, { sideways: 90 }, () => {
      startShape();
      addCylinder(reel.x, reel.y, 0.2, reel.z - 4, reel.z + 4, INVENTOR.copper);
      startShape();
      addCylinder(reel.x, reel.y, 0.25, reel.z - 5.5, reel.z - 4, INVENTOR.cream);
      addCylinder(reel.x, reel.y, 0.25, reel.z + 4, reel.z + 5.5, INVENTOR.cream);
    });

    startShape();
    addBox(0.06, 0.03, 15, 0.94, 0.97, 19, LIGHT_WOOD, { chamfer: 0.03, bevel: 0.03 });

    // A spring that is ready
    addSpring(shapes, { x: 0.78, y: 0.76, z: 19 }, { radius: 0.12, height: 12, coils: 3, colour: '#5ec8ff' });

    // The spring that is being wound around a pin, which grows while the wheel turns
    const height = isWorking ? 12 + frame * 3 : 21;
    startShape();
    addCylinder(PIN.x, PIN.y, 0.21, 19, 21, INVENTOR.darkIron);
    startShape();
    addCylinder(PIN.x, PIN.y, 0.05, 21, 46, INVENTOR.darkIron);
    addSpring(shapes, { ...PIN, z: 21 }, { radius: 0.18, height, coils: Math.round(height / 4), colour: COIL });
    startShape();
    addBall({ ...PIN, z: 47 }, { x: 0.07, y: 0.07, z: 1.8 }, INVENTOR.brass);

    // The wheel with its handle
    startShape();
    addBox(WHEEL.x - 0.1, WHEEL.y - 0.08, 19, WHEEL.x + 0.1, WHEEL.y + 0.08, WHEEL.z, INVENTOR.teal, {
      taper: [0.04, 0.03],
    });
    addCog(shapes, WHEEL, {
      radius: 0.25,
      thickness: 0.1,
      toothCount: 8,
      colour: INVENTOR.brass,
      angle: turn,
      isTwoSided: true,
    });

    const angle = (turn * 9 * Math.PI) / 180;
    const handle = { x: WHEEL.x + 0.12, y: WHEEL.y - Math.sin(angle) * 0.16, z: WHEEL.z + Math.cos(angle) * 3.2 };
    startShape();
    addBox(
      handle.x - 0.06,
      handle.y - 0.03,
      handle.z - 0.8,
      handle.x + 0.05,
      handle.y + 0.03,
      handle.z + 0.8,
      INVENTOR.darkIron,
    );
    startShape();
    addBall({ ...handle, x: handle.x + 0.07 }, { x: 0.07, y: 0.07, z: 1.8 }, INVENTOR.red);
  },
} satisfies SolidDefinition;
