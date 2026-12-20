import { TILE_LENGTH } from '../../config';
import { playBlip } from '../../sound';
import type { SolidDefinition } from '../definition';
import { INVENTOR } from '../inventorShape';

/** How many beats of the music there are between two sparks, from slow to fast. */
const SPEEDS = [4, 2, 1];

/** Every speed has two states: one in which the clock stands still, and one in which it runs. */
const STATE_COUNT = SPEEDS.length * 2;

const FRAME_COUNT = 8;
const FACE_HEIGHT = 32;
const WOOD = '#b9733f';
const DARK_WOOD = '#8a5230';

/** Where the pendulum is in every frame, from -1 to 1, for every speed. */
const SWINGS = [
  [-1, -1, 0, 1, 1, 1, 0, -1],
  [-1, 0, 1, 0, -1, 0, 1, 0],
  [-1, 1, -1, 1, -1, 1, -1, 1],
];

function isRunning(state: number): boolean {
  return state % 2 === 1;
}

function getSpeed(state: number): number {
  return Math.floor(state / 2);
}

/** Every touch makes it go faster, until it stops. */
function getNextState(state: number): number {
  if (!isRunning(state)) {
    return state + 1;
  }

  return state + 2 < STATE_COUNT ? state + 2 : 0;
}

export default {
  name: 'Tick-tock clock',
  category: 'machines',
  searchWords: 'wire spark time music beat rhythm',
  width: 1,
  depth: 1,
  stateCount: STATE_COUNT,
  initialState: 1,
  frameCount: FRAME_COUNT,
  framesPerSecond: 4,
  getSparkBeats: (state) => (isRunning(state) ? SPEEDS[getSpeed(state)] : null),
  interaction: {
    use({ furniture }) {
      furniture.state = getNextState(furniture.state);
      playBlip(isRunning(furniture.state) ? 420 + getSpeed(furniture.state) * 110 : 260);
    },
  },
  /** A spark stops it and starts it again, at the same speed. */
  onSpark({ furniture }) {
    furniture.state += isRunning(furniture.state) ? -1 : 1;

    return {};
  },
  build(shapes, state, frame) {
    const { startShape, addBox, addBall, addCylinder, addMark, turnParts } = shapes;
    const speed = getSpeed(state);
    const step = isRunning(state) ? frame : 0;
    const swing = isRunning(state) ? SWINGS[speed][frame] : 0;

    startShape();
    addBox(0.18, 0.14, 0, 0.82, 0.86, 3, INVENTOR.darkBrass, { chamfer: 0.04 });
    startShape();
    addBox(0.28, 0.24, 3, 0.72, 0.76, 20, DARK_WOOD, { chamfer: 0.03 });

    // The pendulum swings behind a little window, at the front and at the back
    for (const side of [-1, 1]) {
      const surface = 0.5 + side * 0.22;
      startShape();
      addBox(surface - 0.015, 0.34, 6, surface + 0.015, 0.66, 18, INVENTOR.darkIron);
      startShape();
      addBall({ x: surface + side * 0.02, y: 0.5 + swing * 0.09, z: 9 }, { x: 0.04, y: 0.08, z: 2.2 }, INVENTOR.brass);
      addMark({ x: surface + side * 0.02, y: 0.5 + swing * 0.045, z: 14 }, 1, 5, INVENTOR.paleBrass);
    }

    startShape();
    addBox(0.24, 0.16, 20, 0.76, 0.84, 44, WOOD, { chamfer: 0.06 });

    for (const side of [-1, 1]) {
      const face = { x: 0.5 + side * 0.26, y: 0.5, z: FACE_HEIGHT };
      const surface = face.x + (side * 1.8) / TILE_LENGTH;

      turnParts(face, { forward: side * -90 }, () => {
        startShape();
        addCylinder(face.x, face.y, 0.3, face.z, face.z + 1.4, INVENTOR.brass);
        startShape();
        addCylinder(face.x, face.y, 0.24, face.z + 1.4, face.z + 1.8, INVENTOR.cream);
      });

      for (const [across, up] of [
        [0, 3.6],
        [0, -3.6],
        [0.18, 0],
        [-0.18, 0],
      ]) {
        addMark({ x: surface, y: 0.5 + across, z: face.z + up }, 1, 1, INVENTOR.darkBrass);
      }

      turnParts(face, { sideways: (-step * 360) / FRAME_COUNT }, () => {
        startShape();
        addBox(surface - 0.01, 0.47, face.z, surface + 0.01, 0.53, face.z + 4.4, INVENTOR.darkIron);
      });

      addMark({ x: surface + side * 0.01, y: 0.5, z: face.z }, 2, 2, INVENTOR.red);
    }

    // The key that winds it up
    startShape();
    addBox(0.47, 0.84, 30, 0.53, 0.92, 32, INVENTOR.steel);
    addBox(0.4, 0.9, 27, 0.6, 0.94, 35, INVENTOR.paleBrass, { chamfer: 0.04 });

    startShape();
    addBox(0.2, 0.12, 44, 0.8, 0.88, 47, INVENTOR.brass, { chamfer: 0.06, bevel: 0.05 });

    // A lamp for every speed. They glow while the clock runs.
    SPEEDS.forEach((_beats, i) => {
      const y = 0.26 + i * 0.24;
      const isOn = i <= speed;
      const colour = isRunning(state) ? INVENTOR.lampOn : '#d9a441';
      startShape();
      addCylinder(0.5, y, 0.08, 47, 48.4, INVENTOR.darkIron);
      startShape();
      addBall({ x: 0.5, y, z: 50 }, { x: 0.11, y: 0.11, z: 2.6 }, isOn ? colour : INVENTOR.lampOff);
    });
  },
} satisfies SolidDefinition;
