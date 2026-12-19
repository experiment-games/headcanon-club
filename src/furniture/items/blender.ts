import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import { BLENDER_STATE_COUNT, getBlenderLook } from '../blenderContents';
import { addCounter, BAMBOO } from '../counterShape';
import type { SolidDefinition } from '../definition';

const CASING = '#ee6a5b';
const GLASS = '#c8ecfa';

const MIDDLE = { x: 0.42, y: 0.42 };
const JAR = { bottom: 24, top: 38, halfWidth: 0.2 };

/** How the jar shakes while it mixes, in tiles to the side, and how far the lid jumps, in pixels. */
const SHAKES = [
  { shift: 0, hop: 0 },
  { shift: 0.03, hop: 1 },
  { shift: 0, hop: 0 },
  { shift: -0.03, hop: 1 },
];

export default {
  name: 'Blender',
  category: 'work',
  searchWords: 'juice bar drink mixer fruit pirate',
  width: 1,
  depth: 1,
  isCounter: true,
  stateCount: BLENDER_STATE_COUNT,
  frameCount: SHAKES.length,
  framesPerSecond: 12,
  build(shapes, state, frame) {
    const { startShape, addBox, addCylinder, addGlass, addMark } = shapes;
    const { colour, level, isMixing } = getBlenderLook(state);
    const { shift, hop } = isMixing ? SHAKES[frame] : SHAKES[0];
    const { x } = MIDDLE;
    const y = MIDDLE.y + shift;
    const { bottom, top, halfWidth } = JAR;
    addCounter(shapes, BAMBOO);

    // Motor with its buttons
    startShape();
    addBox(x - 0.24, MIDDLE.y - 0.24, 18, x + 0.24, MIDDLE.y + 0.24, bottom, CASING, { chamfer: 0.05, taper: 0.03 });
    addMark({ x: x + 0.23, y: MIDDLE.y - 0.1, z: 21 }, 2, 2, isMixing ? '#8ff0c8' : '#fffdf6');
    addMark({ x: x + 0.23, y: MIDDLE.y + 0.1, z: 21 }, 2, 2, COLOURS.mustard);

    if (colour) {
      const surface = Math.round(bottom + 1 + (top - bottom - 2) * level);
      startShape();
      addCylinder(x, y, halfWidth - 0.045, bottom + 1, surface - 1, colour);
      addCylinder(x, y, halfWidth - 0.045, surface - 1, surface, shadeColour(colour, 0.3));

      if (isMixing) {
        for (const [i, height] of [0.25, 0.55, 0.8].entries()) {
          const place = { x: x + 0.14, y: y + (((i + frame) % 3) - 1) * 0.08, z: bottom + (surface - bottom) * height };
          addMark(place, 2, 1, shadeColour(colour, 0.4));
        }
      }
    }

    startShape();
    addGlass(x - halfWidth, y - halfWidth, bottom, x + halfWidth, y + halfWidth, top, GLASS, 0.14, { chamfer: 0.06 });
    startShape();
    addBox(x - 0.03, y + halfWidth, bottom + 4, x + 0.03, y + halfWidth + 0.1, top - 3, CASING);
    startShape();
    addBox(x - 0.21, y - 0.21, top + hop, x + 0.21, y + 0.21, top + 2 + hop, CASING, { chamfer: 0.05 });
    startShape();
    addCylinder(x, y, 0.06, top + 2 + hop, top + 4 + hop, COLOURS.mustard);

    // Clean glasses
    for (const glassX of [0.28, 0.56]) {
      startShape();
      addGlass(glassX - 0.07, 0.76, 18, glassX + 0.07, 0.9, 25, GLASS, 0.5, { chamfer: 0.03 });
    }
  },
} satisfies SolidDefinition;
