import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';
import { addParrot, PARROT_FRAME_COUNT, PARROT_FRAMES_PER_SECOND } from '../parrotShape';

const PERCH_HEIGHT = 27;
const PARROT = { body: '#e5493f', wings: '#3f7fe0', edge: '#ffc94d' };

export default {
  name: 'Parrot',
  category: 'pets',
  searchWords: 'pirate bird perch animal',
  foundAt: 'treasure',
  isAlive: true,
  width: 1,
  depth: 1,
  stateCount: 2,
  parrot: { name: 'Parrot', colour: PARROT.body, place: [0.5, 0.46], height: PERCH_HEIGHT + 26 },
  interaction: {
    use: ({ askParrot }) => askParrot(),
  },
  frameCount: PARROT_FRAME_COUNT,
  framesPerSecond: PARROT_FRAMES_PER_SECOND,
  build(shapes, state, frame) {
    const { startShape, addBox, addCylinder } = shapes;

    // Perch, with a bowl of seeds
    startShape();
    addCylinder(0.5, 0.5, 0.3, 0, 3, COLOURS.darkWood, { bevel: 0.05 });
    startShape();
    addCylinder(0.5, 0.5, 0.05, 3, PERCH_HEIGHT, COLOURS.wood);
    startShape();
    addBox(0.46, 0.12, PERCH_HEIGHT - 2, 0.54, 0.88, PERCH_HEIGHT, COLOURS.wood);
    startShape();
    addCylinder(0.5, 0.86, 0.1, PERCH_HEIGHT, PERCH_HEIGHT + 3, COLOURS.teal, { taper: -0.03 });

    addParrot(shapes, { x: 0.5, y: 0.46, z: PERCH_HEIGHT }, PARROT, frame, state === 1);
  },
} satisfies SolidDefinition;
