import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

export default {
  name: 'Fish tank',
  category: 'decoration',
  searchWords: 'aquarium animal pet water',
  width: 1,
  depth: 1,
  frameCount: 4,
  framesPerSecond: 2,
  getLight: () => ({ z: 18, radius: 40, colour: '#7fe4ff', intensity: 0.5 }),
  build({ addBox, addGlass }, _variant, frame) {
    const stroke = [0, 0.13, 0.26, 0.13][frame];
    const isReturning = frame >= 2;

    addBox(0.1, 0.1, 0, 0.9, 0.9, 10, COLOURS.navy);
    addBox(0.12, 0.12, 10, 0.88, 0.88, 26, { top: '#c6f1fb', left: '#58c3e6', right: '#3aa3cf' });

    // Water plants
    addBox(0.16, 0.76, 10, 0.22, 0.82, 14, COLOURS.leaf);
    addBox(0.26, 0.78, 10, 0.32, 0.84, 13, COLOURS.leaf);
    addBox(0.76, 0.16, 10, 0.82, 0.22, 14, COLOURS.leaf);
    addBox(0.78, 0.26, 10, 0.84, 0.32, 13, COLOURS.leaf);

    // The fish swim back and forth through the middle, which can be seen below the lid from every side.
    // Orange fish, along y
    const orangeStart = 0.24 + stroke;
    const orangeTail = isReturning ? orangeStart + 0.24 : orangeStart - 0.08;
    addBox(0.45, orangeStart, 11, 0.55, orangeStart + 0.24, 14, '#ffa52e');
    addBox(0.48, orangeTail, 11, 0.52, orangeTail + 0.08, 14, '#f07f1c');

    // Coral fish, along x
    const coralStart = 0.5 - stroke;
    const coralTail = isReturning ? coralStart - 0.08 : coralStart + 0.24;
    addBox(coralStart, 0.46, 16, coralStart + 0.24, 0.54, 18, '#ff6a6f');
    addBox(coralTail, 0.48, 16, coralTail + 0.08, 0.52, 18, '#d63f73');

    // Air bubbles
    addBox(0.3, 0.64, 12 + frame, 0.35, 0.69, 13 + frame, '#e9fbff');
    addBox(0.66, 0.34, 15 - frame, 0.71, 0.39, 16 - frame, '#e9fbff');

    addGlass(0.12, 0.12, 10, 0.88, 0.88, 26, {
      top: '#c6f1fb',
      left: 'rgba(88,195,230,.15)',
      right: 'rgba(58,163,207,.15)',
    });
    addBox(0.1, 0.1, 26, 0.9, 0.9, 28, COLOURS.dark);
  },
} satisfies SolidDefinition;
