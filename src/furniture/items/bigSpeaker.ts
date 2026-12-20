import { COLOURS } from '../../drawing/palette';
import { NEON } from '../cityShape';
import type { SolidDefinition } from '../definition';

const BODY = '#3b3862';

export default {
  name: 'Big speaker',
  category: 'fun',
  searchWords: 'music sound studio loud bass city',
  width: 1,
  depth: 1,
  frameCount: 2,
  framesPerSecond: 4,
  getVariant: (_state, { musicOn }) => (musicOn ? 1 : 0),
  getLight: (_speaker, { musicOn }) => (musicOn ? { z: 22, radius: 50, colour: NEON.cyan, intensity: 0.6 } : null),
  build({ startShape, addBox, addMark }, isPlaying, frame) {
    const isLoud = isPlaying === 1 && frame === 1;
    startShape();
    addBox(0.16, 0.12, 0, 0.78, 0.88, 3, COLOURS.dark);
    startShape();
    addBox(0.14, 0.1, 3, 0.8, 0.9, 44, BODY, { bevel: 0.03 });

    // The cones move a pixel further out on the beat.
    for (const { z, size } of [
      { z: 15, size: 11 },
      { z: 33, size: 7 },
    ]) {
      const reach = isLoud ? 0.84 : 0.81;
      startShape();
      addBox(0.8, 0.5 - size / 32 - 0.03, z - size / 2 - 1, 0.81, 0.5 + size / 32 + 0.03, z + size / 2 + 1, '#57527d', {
        chamfer: 0.04,
      });
      startShape();
      addBox(0.8, 0.5 - size / 32, z - size / 2, reach, 0.5 + size / 32, z + size / 2, COLOURS.dark, { chamfer: 0.04 });
      addMark({ x: reach, y: 0.5, z }, 3, 3, isPlaying ? NEON.cyan : '#8d96b3');
    }

    startShape();
    addBox(0.8, 0.16, 41, 0.81, 0.84, 42, NEON.pink, { isGlowing: true });
  },
} satisfies SolidDefinition;
