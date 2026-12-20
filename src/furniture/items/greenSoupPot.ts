import { SOUPS } from '../bowlContents';
import type { SolidDefinition } from '../definition';
import { addSoupPot, NOODLE_STATION } from '../noodleShape';

export default {
  ...NOODLE_STATION,
  name: 'Green soup',
  frameCount: 4,
  framesPerSecond: 3,
  build: (shapes, _variant, frame) => addSoupPot(shapes, SOUPS.green.colour, frame),
} satisfies SolidDefinition;
