import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

const RED = '#e5493f';
const BLUE = '#3f7fe0';
const YELLOW = '#ffc94d';
const FACE = '#fffdf6';
const BEAK = '#4a3f58';

const PERCH_HEIGHT = 27;

/** How the parrot moves: how far its head goes up and to the front, and whether its wings are up, per frame. */
const FRAMES = [
  { up: 0, forward: 0, isFlapping: false },
  { up: 0, forward: 0, isFlapping: false },
  { up: 1, forward: 0.03, isFlapping: false },
  { up: 0, forward: 0, isFlapping: false },
  { up: 1, forward: 0.03, isFlapping: false },
  { up: 0, forward: 0, isFlapping: true },
  { up: 1, forward: 0, isFlapping: false },
  { up: 0, forward: 0, isFlapping: true },
];

export default {
  name: 'Parrot',
  category: 'pets',
  searchWords: 'pirate bird perch animal',
  foundAt: 'treasure',
  width: 1,
  depth: 1,
  frameCount: FRAMES.length,
  framesPerSecond: 3,
  build({ startShape, addBox, addCylinder, addBall, addMark, turnParts }, _state, frame) {
    const { up, forward, isFlapping } = FRAMES[frame];

    // Perch, with a bowl of seeds
    startShape();
    addCylinder(0.5, 0.5, 0.3, 0, 3, COLOURS.darkWood, { bevel: 0.05 });
    startShape();
    addCylinder(0.5, 0.5, 0.05, 3, PERCH_HEIGHT, COLOURS.wood);
    startShape();
    addBox(0.46, 0.12, PERCH_HEIGHT - 2, 0.54, 0.88, PERCH_HEIGHT, COLOURS.wood);
    startShape();
    addCylinder(0.5, 0.86, 0.1, PERCH_HEIGHT, PERCH_HEIGHT + 3, COLOURS.teal, { taper: -0.03 });

    // Tail, body and head
    turnParts({ x: 0.4, y: 0.46, z: PERCH_HEIGHT + 3 }, { forward: 24 }, () => {
      startShape();
      addBox(0.33, 0.4, PERCH_HEIGHT - 10, 0.39, 0.52, PERCH_HEIGHT + 4, BLUE);
    });
    startShape();
    addBall({ x: 0.5, y: 0.46, z: PERCH_HEIGHT + 6 }, { x: 0.15, y: 0.14, z: 6.5 }, RED);

    for (const side of [-1, 1]) {
      const shoulder = { x: 0.46, y: 0.46 + side * 0.12, z: PERCH_HEIGHT + 9 };
      turnParts(shoulder, { sideways: side * (isFlapping ? -112 : -12) }, () => {
        startShape();
        addBox(
          shoulder.x - 0.12,
          shoulder.y - 0.03,
          shoulder.z - 9,
          shoulder.x + 0.08,
          shoulder.y + 0.03,
          shoulder.z,
          BLUE,
        );
        addBox(
          shoulder.x - 0.11,
          shoulder.y - 0.035,
          shoulder.z - 3,
          shoulder.x + 0.09,
          shoulder.y + 0.035,
          shoulder.z,
          YELLOW,
        );
      });
    }

    const head = { x: 0.55 + forward, y: 0.46, z: PERCH_HEIGHT + 14 + up };
    startShape();
    addBall(head, { x: 0.13, y: 0.13, z: 4.2 }, RED);

    for (const side of [-1, 1]) {
      const cheek = { x: head.x + 0.06, y: head.y + side * 0.11, z: head.z };
      addMark(cheek, 3, 3, FACE);
      addMark(cheek, 1, 1, COLOURS.dark);
    }

    startShape();
    addBox(head.x + 0.1, head.y - 0.04, head.z - 3, head.x + 0.2, head.y + 0.04, head.z + 1, BEAK, {
      taper: [0.02, 0.01],
    });
    startShape();
    addBox(
      head.x - 0.08,
      head.y - 0.03,
      head.z + 3,
      head.x + 0.02,
      head.y + 0.03,
      head.z + 6,
      shadeColour(RED, -0.12),
      {
        taper: 0.02,
      },
    );
  },
} satisfies SolidDefinition;
