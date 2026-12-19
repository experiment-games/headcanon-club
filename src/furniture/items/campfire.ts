import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { ShapeBuilder, SolidDefinition } from '../definition';

const STONE = '#a7a5b8';
const ASH = '#5d5266';
const FLAME = '#ff8f3c';
const FLAME_EDGE = '#f2603c';
const FLAME_HEART = '#ffe88a';
const MIDDLE = 0.5;

/** The stones around the fire: how large each one is, in tiles. */
const STONES = [0.12, 0.1, 0.13, 0.11, 0.1, 0.13, 0.11, 0.12, 0.1];

/** The fire, per frame: how high the large flame and the two small ones are, and how far the tip blows aside. */
const FRAMES = [
  { heights: [18, 9, 11], sway: 0 },
  { heights: [15, 12, 8], sway: 0.035 },
  { heights: [19, 8, 12], sway: 0.01 },
  { heights: [16, 11, 9], sway: -0.035 },
];

/** Where the surface of the large flame is, seen from each corner of the tile. */
const HEART_SIDES = [MIDDLE - 0.11, MIDDLE + 0.11];

const SMALL_FLAMES = [
  { x: 0.63, y: 0.4 },
  { x: 0.38, y: 0.62 },
];

function addFlames({ startShape, addCylinder, addMark }: ShapeBuilder, frame: number): void {
  const { heights, sway } = FRAMES[frame];

  SMALL_FLAMES.forEach(({ x, y }, i) => {
    startShape();
    addCylinder(x, y, 0.1, 2, 5, FLAME_EDGE, { taper: -0.02, isGlowing: true });
    addCylinder(x - sway, y + sway, 0.12, 5, 3 + heights[i + 1], FLAME_EDGE, { taper: 0.11, isGlowing: true });
  });

  startShape();
  addCylinder(MIDDLE, MIDDLE, 0.12, 2, 6, FLAME, { taper: -0.08, isGlowing: true });
  addCylinder(MIDDLE, MIDDLE, 0.2, 6, 10, FLAME, { taper: 0.04, isGlowing: true });
  addCylinder(MIDDLE + sway, MIDDLE - sway, 0.16, 10, 3 + heights[0], FLAME, { taper: 0.15, isGlowing: true });

  // Its heart is painted on, so that it is in the middle from every side.
  for (const x of HEART_SIDES) {
    for (const y of HEART_SIDES) {
      addMark({ x, y, z: 7 }, 4, 5, FLAME_HEART);
      addMark({ x, y, z: 11 }, 2, 4, FLAME_HEART);
    }
  }
}

export default {
  name: 'Campfire',
  category: 'scenery',
  width: 1,
  depth: 1,
  frameCount: FRAMES.length,
  framesPerSecond: 5,
  getLight: () => ({ z: 12, radius: 92, colour: '#ffa64d', intensity: 0.95 }),
  build(shapes, _variant, frame) {
    const { startShape, addCylinder, addBall, turnParts } = shapes;
    startShape();
    addCylinder(MIDDLE, MIDDLE, 0.34, 0, 1, ASH);

    STONES.forEach((size, i) => {
      const angle = (i / STONES.length) * Math.PI * 2;
      const stone = { x: MIDDLE + Math.cos(angle) * 0.38, y: MIDDLE + Math.sin(angle) * 0.38, z: 1 };
      const form = { squareness: 2.6 };
      startShape();
      addBall(stone, { x: size, y: size, z: size * 30 }, shadeColour(STONE, (i % 3) * 0.1 - 0.1), { minZ: 0 }, form);
    });

    // Logs that lean against each other
    for (const twist of [20, 140, 260]) {
      turnParts({ x: MIDDLE, y: MIDDLE, z: 0 }, { twist }, () =>
        turnParts({ x: MIDDLE, y: MIDDLE, z: 9 }, { forward: 50 }, () => {
          startShape();
          addCylinder(MIDDLE, MIDDLE, 0.065, -2, 10, COLOURS.darkWood);
          addCylinder(MIDDLE, MIDDLE, 0.065, 10, 12, shadeColour(COLOURS.darkWood, -0.45));
        }),
      );
    }

    addFlames(shapes, frame);
  },
} satisfies SolidDefinition;
