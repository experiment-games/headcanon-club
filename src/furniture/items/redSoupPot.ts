import { SOUPS } from '../bowlContents';
import type { SolidDefinition } from '../definition';
import { addSoupPot, NOODLE_STATION } from '../noodleShape';

export default {
  ...NOODLE_STATION,
  name: 'Red soup',
  frameCount: 4,
  framesPerSecond: 3,
  build: (shapes, _variant, frame) => addSoupPot(shapes, SOUPS.red.colour, frame),
} satisfies SolidDefinition;
