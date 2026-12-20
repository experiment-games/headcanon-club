import { playChime } from '../../sound';
import type { SolidDefinition } from '../definition';
import { INVENTOR } from '../inventorShape';

/** From low to high. They are all in the same key as the songs, so that they always sound good together. */
const NOTES = [60, 62, 64, 67, 69, 72, 74, 76];
const COLOURS = ['#ee5a5a', '#ff9f43', '#ffd75e', '#8fd14f', '#2fb59a', '#5ec8ff', '#6f7cf0', '#c77ae6'];

const TOP = 37;

/** In pixels. A longer tube has a lower note. */
const LONGEST_TUBE = 27;
const LENGTH_STEP = 2;

export default {
  name: 'Chime',
  category: 'machines',
  searchWords: 'wire spark music note bell song instrument tune play',
  width: 1,
  depth: 1,
  stateCount: NOTES.length,
  interaction: {
    use({ furniture }) {
      furniture.state = (furniture.state + 1) % NOTES.length;
      playChime(NOTES[furniture.state]);
    },
  },
  onSpark({ furniture }) {
    playChime(NOTES[furniture.state]);

    return {};
  },
  build({ startShape, addBox, addCylinder, addBall }, note) {
    const tubeTop = TOP - 4;

    startShape();
    addBox(0.3, 0.12, 0, 0.7, 0.88, 3, '#8a5230', { chamfer: 0.04, bevel: 0.03 });

    for (const y of [0.16, 0.78]) {
      startShape();
      addBox(0.46, y, 3, 0.54, y + 0.06, TOP, '#b9733f');
    }

    startShape();
    addBox(0.42, 0.1, TOP, 0.58, 0.9, TOP + 3, '#b9733f', { bevel: 0.03 });
    startShape();
    addBox(0.48, 0.48, tubeTop, 0.52, 0.52, TOP, INVENTOR.darkIron);
    startShape();
    addCylinder(0.5, 0.5, 0.13, tubeTop - LONGEST_TUBE + note * LENGTH_STEP, tubeTop, COLOURS[note]);
    startShape();
    addCylinder(0.5, 0.5, 0.135, tubeTop - 4, tubeTop - 2, INVENTOR.paleBrass);
    startShape();
    addBall({ x: 0.5, y: 0.5, z: TOP + 5 }, { x: 0.07, y: 0.07, z: 2 }, COLOURS[note]);
  },
} satisfies SolidDefinition;
