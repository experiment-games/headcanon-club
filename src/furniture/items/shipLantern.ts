import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

const IRON = '#3d3a5c';
const BRASS = COLOURS.mustard;
const GLOW = '#ffc46b';
const FLAME = '#ff8f3c';
const FLAME_HEART = '#ffe88a';

/** Where the surface of the flame is, seen from each corner of the tile. */
const HEART_SIDES = [0.39, 0.61];

const BARS = [
  [0.22, 0.5],
  [0.78, 0.5],
  [0.5, 0.22],
  [0.5, 0.78],
];

const GLASS_BOTTOM = 6;
const GLASS_TOP = 26;

/** The flame, per frame: how high it is, and how far its tip blows to the side. */
const FLAMES = [
  { height: 14, sway: 0 },
  { height: 16, sway: 0.025 },
  { height: 13, sway: 0.01 },
  { height: 15, sway: -0.025 },
];

export default {
  name: "Ship's lantern",
  category: 'lights',
  searchWords: 'pirate boat light fire candle',
  foundAt: 'treasure',
  width: 1,
  depth: 1,
  frameCount: FLAMES.length,
  framesPerSecond: 5,
  getLight: () => ({ z: 18, radius: 82, colour: GLOW, intensity: 1 }),
  build({ startShape, addCylinder, addBox, addGlass, addMark }, _state, frame) {
    const { height, sway } = FLAMES[frame];

    // Foot
    startShape();
    addCylinder(0.5, 0.5, 0.36, 0, 3, IRON, { bevel: 0.04 });
    startShape();
    addCylinder(0.5, 0.5, 0.31, 3, GLASS_BOTTOM, BRASS, { taper: 0.03 });

    // A candle with a large flame, which is lightest in its middle
    startShape();
    addCylinder(0.5, 0.5, 0.12, GLASS_BOTTOM, GLASS_BOTTOM + 3, '#fff6e4');
    startShape();
    addCylinder(0.5, 0.5, 0.1, GLASS_BOTTOM + 3, GLASS_BOTTOM + 6, FLAME, { taper: -0.08, isGlowing: true });
    addCylinder(0.5, 0.5, 0.18, GLASS_BOTTOM + 6, GLASS_BOTTOM + 9, FLAME, { taper: 0.03, isGlowing: true });
    addCylinder(0.5 + sway, 0.5 - sway, 0.15, GLASS_BOTTOM + 9, GLASS_BOTTOM + 4 + height, FLAME, {
      taper: 0.14,
      isGlowing: true,
    });

    // Its heart is painted on, so that it is in the middle from every side.
    for (const x of HEART_SIDES) {
      for (const y of HEART_SIDES) {
        addMark({ x, y, z: GLASS_BOTTOM + 7 }, 4, 5, FLAME_HEART);
        addMark({ x, y, z: GLASS_BOTTOM + 10 }, 2, 4, FLAME_HEART);
      }
    }

    // Glass between four bars
    startShape();
    addGlass(0.22, 0.22, GLASS_BOTTOM, 0.78, 0.78, GLASS_TOP, GLOW, 0.16, { chamfer: 0.16 });

    // In the middle of every side, where they are never in front of the flame
    for (const [x, y] of BARS) {
      startShape();
      addBox(x - 0.025, y - 0.025, GLASS_BOTTOM, x + 0.025, y + 0.025, GLASS_TOP, IRON);
    }

    // Roof, with a ring to hang it from
    startShape();
    addCylinder(0.5, 0.5, 0.38, GLASS_TOP, GLASS_TOP + 2, IRON);
    startShape();
    addCylinder(0.5, 0.5, 0.33, GLASS_TOP + 2, GLASS_TOP + 8, BRASS, { taper: 0.22 });
    startShape();
    addCylinder(0.5, 0.5, 0.1, GLASS_TOP + 8, GLASS_TOP + 10, shadeColour(BRASS, -0.15));
    startShape();

    for (const y of [0.36, 0.59]) {
      addBox(0.475, y, GLASS_TOP + 10, 0.525, y + 0.05, GLASS_TOP + 14, IRON);
    }

    addBox(0.475, 0.36, GLASS_TOP + 14, 0.525, 0.64, GLASS_TOP + 16, IRON);
  },
} satisfies SolidDefinition;
