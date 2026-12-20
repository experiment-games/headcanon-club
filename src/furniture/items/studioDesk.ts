import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { Vector } from '../../types';
import { NEON } from '../cityShape';
import type { ShapeBuilder, SolidDefinition } from '../definition';

const BODY = '#3b3862';
const TOP = '#2a2740';
const PAD_COLOURS = [NEON.pink, NEON.amber, NEON.cyan, NEON.lime];

/** How high the bars on the screen are, for every frame while music plays. */
const BARS = [
  [4, 7, 3, 8, 5, 9, 4, 6],
  [7, 4, 8, 5, 9, 4, 7, 3],
  [3, 8, 5, 9, 4, 6, 8, 5],
  [8, 5, 9, 3, 7, 4, 5, 8],
];

function addPads({ startShape, addBox }: ShapeBuilder, isPlaying: boolean, frame: number): void {
  for (let row = 0; row < 4; row++) {
    for (let column = 0; column < 4; column++) {
      const [x, y]: Vector = [0.5 + row * 0.1, 1.06 + column * 0.13];
      const isLit = isPlaying && (row + column * 3 + frame) % 4 === 0;
      const colour = PAD_COLOURS[row];
      startShape();
      addBox(x, y, 17, x + 0.07, y + 0.09, 18.4, isLit ? '#fffdf6' : shadeColour(colour, -0.1), { isGlowing: isLit });
    }
  }
}

export default {
  name: 'Studio desk',
  category: 'scenery',
  width: 1,
  depth: 3,
  useTile: [1, 1],
  isStudioDesk: true,
  frameCount: BARS.length,
  framesPerSecond: 4,
  getVariant: (_state, { musicOn }) => (musicOn ? 1 : 0),
  getLight: () => ({ z: 30, position: [0.9, 1.5], radius: 66, colour: NEON.violet, intensity: 0.8 }),
  build(shapes, variant, frame) {
    const { startShape, addBox, addCylinder, addMark } = shapes;
    const isPlaying = variant === 1;
    startShape();
    addBox(0.18, 0.16, 0, 0.82, 2.84, 3, COLOURS.dark);
    startShape();
    addBox(0.14, 0.1, 3, 0.88, 2.9, 14, BODY, { bevel: 0.02 });
    addBox(0.88, 0.2, 5, 0.9, 2.8, 6.4, NEON.violet, { isGlowing: true });
    startShape();
    addBox(0.1, 0.06, 14, 0.94, 2.94, 17, TOP, { bevel: 0.03 });
    addPads(shapes, isPlaying, frame);

    // Sliders and knobs on both sides of the pads
    for (const start of [0.2, 1.84]) {
      for (let i = 0; i < 5; i++) {
        const y = start + i * 0.16;
        const height = 0.5 + ((i * 3 + (isPlaying ? frame : 0)) % 4) * 0.08;
        startShape();
        addBox(0.48, y, 17, 0.84, y + 0.03, 17.3, '#57527d');
        addBox(height, y - 0.03, 17, height + 0.06, y + 0.06, 19, '#e9e6f6');
      }
    }

    // Screen with the bars of the song
    startShape();
    addBox(0.2, 1.4, 17, 0.28, 1.6, 22, COLOURS.dark);
    startShape();
    addBox(0.18, 0.78, 21, 0.26, 2.22, 38, COLOURS.dark, { bevel: 0.02 });
    startShape();
    addBox(0.26, 0.84, 22.5, 0.27, 2.16, 36.5, '#1d1938', { isGlowing: true });

    for (let i = 0; i < 8; i++) {
      const height = isPlaying ? BARS[frame][i] : 2;
      const colour = [NEON.cyan, NEON.violet, NEON.pink][i % 3];
      addBox(0.27, 0.92 + i * 0.15, 24, 0.28, 1.02 + i * 0.15, 24 + height, colour, { isGlowing: true });
    }

    // Speakers
    for (const y of [0.2, 2.36]) {
      startShape();
      addBox(0.14, y, 17, 0.46, y + 0.44, 37, BODY, { bevel: 0.03 });
      addMark({ x: 0.46, y: y + 0.22, z: 24 }, 7, 7, TOP);
      addMark({ x: 0.46, y: y + 0.22, z: 24 }, 3, 3, isPlaying && frame % 2 ? '#fffdf6' : '#8d96b3');
      addMark({ x: 0.46, y: y + 0.22, z: 32 }, 4, 4, TOP);
    }

    startShape();
    addCylinder(0.64, 2.8, 0.06, 17, 22, '#e2559a', { taper: -0.015 });
  },
} satisfies SolidDefinition;
