import type { Vector } from '../../types';
import type { SolidDefinition } from '../definition';
import { INVENTOR } from '../inventorShape';
import {
  addRobotAntenna,
  addRobotArm,
  addRobotBody,
  addRobotHead,
  addRobotWheel,
  ROBOT_BODY_HEIGHT,
  ROBOT_BODY_RADIUS,
  ROBOT_WHEEL_HEIGHT,
  type RobotEye,
  type RobotLook,
} from '../robotShape';

const LOOK: RobotLook = { paint: INVENTOR.teal, trim: INVENTOR.brass, lens: '#bfefff' };
const MIDDLE = { x: 0.5, y: 0.5 };

interface Moment {
  eye: RobotEye;
  pupil?: Vector;
  /** How far the head tips to its side, in degrees. */
  tilt?: number;
  /** How far the arm that waves is lifted to the side, in degrees. At 180 it points straight up. */
  wave?: number;
  /** How far that arm swings to the front, in degrees. */
  swing?: number;
  /** How far the whole robot is off the floor, in pixels. */
  hop?: number;
}

const RESTING: Moment = { eye: 'look' };

/** What it does in every frame: it looks around and blinks, and then waves. */
const MOMENTS: Moment[] = [
  RESTING,
  RESTING,
  { eye: 'blink' },
  RESTING,
  { eye: 'look', pupil: [-1, 0], tilt: 5 },
  { eye: 'look', pupil: [-1, 0], tilt: 5 },
  { eye: 'look', pupil: [1, 0], tilt: -5 },
  { eye: 'look', pupil: [1, 0], tilt: -5 },
  { eye: 'blink' },
  { eye: 'look', wave: 70 },
  { eye: 'smile', wave: 118, swing: 34, tilt: -6, hop: 1 },
  { eye: 'smile', wave: 118, swing: -34, tilt: -6 },
  { eye: 'smile', wave: 118, swing: 34, tilt: -6, hop: 1 },
  { eye: 'smile', wave: 118, swing: -34, tilt: -6 },
  { eye: 'smile', wave: 118, swing: 34, tilt: -6, hop: 1 },
  { eye: 'look', wave: 70 },
];

const RESTING_ARM_LIFT = 14;

/** A robot buddy that keeps someone company. It looks around, and waves now and then. */
export default {
  category: 'decoration',
  foundAt: 'activity',
  collectedWith: 'scrapyardRun',
  isAlive: true,
  width: 1,
  depth: 1,
  frameCount: MOMENTS.length,
  framesPerSecond: 3,
  build(shapes, _variant, frame) {
    const { startShape, addBox, addMark, shakeOffSnow } = shapes;
    const { eye, pupil, tilt = 0, wave = RESTING_ARM_LIFT, swing = 0, hop = 0 } = MOMENTS[frame];
    const bottom = hop + ROBOT_WHEEL_HEIGHT;
    const top = bottom + ROBOT_BODY_HEIGHT;

    // It moves too much for snow to stay on it
    shakeOffSnow(() => {
      addRobotWheel(shapes, { ...MIDDLE, z: hop }, LOOK.trim);
      addRobotBody(shapes, { ...MIDDLE, z: bottom }, LOOK, INVENTOR.lampOn);

      for (const side of [-1, 1]) {
        const shoulder = { x: MIDDLE.x, y: MIDDLE.y + side * (ROBOT_BODY_RADIUS + 0.02), z: top - 3 };
        const turn = side === 1 ? { sideways: wave, forward: swing } : { sideways: -RESTING_ARM_LIFT };
        addRobotArm(shapes, shoulder, turn, LOOK.trim);
      }

      addRobotHead(shapes, { ...MIDDLE, z: top }, LOOK, { eye, pupil, tilt }, (crown) =>
        addRobotAntenna(shapes, crown, INVENTOR.lampOn),
      );

      // A bow tie, because it is dressed for a visit
      const knot = { x: MIDDLE.x + ROBOT_BODY_RADIUS + 0.01, y: MIDDLE.y, z: top - 0.5 };
      startShape();

      for (const side of [-1, 1]) {
        const [minY, maxY] = [knot.y, knot.y + side * 0.14].sort((first, second) => first - second);
        addBox(knot.x - 0.04, minY, knot.z - 1.5, knot.x + 0.03, maxY, knot.z + 1.5, INVENTOR.red, { chamfer: 0.02 });
      }

      addMark({ ...knot, x: knot.x + 0.03 }, 1, 1, INVENTOR.cream);
    });
  },
} satisfies SolidDefinition;
