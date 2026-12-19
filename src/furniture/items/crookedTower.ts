import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import { createRandom } from '../../random';
import {
  addDoor,
  addLantern,
  addPanel,
  addSign,
  addWalls,
  addWindow,
  createDoorLight,
  getNightVariant,
  type Walls,
} from '../buildingShape';
import type { ShapeBuilder, SolidDefinition } from '../definition';

// Where the robes are. It is hardly wider than its door, and its roof is the hat that goes with them.

const STONE = '#b3adc9';
const PLASTER = '#f3e6cf';
const ROOF = '#6a4fb3';
const MIDDLE = 1.5;

const BASE: Walls = { minX: 0.5, minY: 0.6, maxX: 2.4, maxY: 2.4 };
const BASE_TOP = 72;

/** The floor above it, which is larger and stands a bit to the side. */
const UPPER: Walls = { minX: 0.35, minY: 0.62, maxX: 2.62, maxY: 2.8 };
const UPPER_TOP = 104;

/** The parts of the roof from bottom to top. Each is a bit further to the side, like the hat of a wizard. */
const ROOF_PARTS = [
  { x: 1.48, y: 1.7, radius: 1.12, taper: 0.34, bottom: 110, top: 124 },
  { x: 1.46, y: 1.76, radius: 0.78, taper: 0.32, bottom: 124, top: 138 },
  { x: 1.44, y: 1.9, radius: 0.48, taper: 0.28, bottom: 138, top: 149 },
  { x: 1.42, y: 2.12, radius: 0.24, taper: 0.16, bottom: 149, top: 156 },
];

/** Adds stones in other tones to the front and the side that is seen. */
function addStones(shapes: ShapeBuilder): void {
  const random = createRandom(11);
  shapes.startShape();

  for (let i = 0; i < 26; i++) {
    const face = i % 2 ? 'front' : 'right';
    const [first, last] = face === 'front' ? [BASE.minY, BASE.maxY] : [BASE.minX, BASE.maxX];
    const start = first + 0.04 + random() * (last - first - 0.4);
    const bottom = 8 + Math.floor(random() * 14) * 4;
    const shade = random() < 0.5 ? -0.12 : 0.14;
    addPanel(
      shapes,
      BASE,
      { face, start, end: start + 0.3, bottom, top: bottom + 3, depth: 0.01 },
      shadeColour(STONE, shade),
    );
  }
}

function addRoof({ startShape, addCylinder, addBall, addMark }: ShapeBuilder): void {
  // Brim and band
  startShape();
  addCylinder(1.48, 1.7, 1.28, UPPER_TOP, UPPER_TOP + 3, shadeColour(ROOF, -0.12), { bevel: 0.05 });
  startShape();
  addCylinder(1.48, 1.7, 1.15, UPPER_TOP + 3, UPPER_TOP + 6, COLOURS.mustard);

  for (const { x, y, radius, taper, bottom, top } of ROOF_PARTS) {
    startShape();
    addCylinder(x, y, radius, bottom, top, ROOF, { taper });
  }

  startShape();
  addBall({ x: 1.42, y: 2.24, z: 158 }, { x: 0.15, y: 0.15, z: 3 }, COLOURS.mustard);

  // Dots like stars
  startShape();
  addCylinder(1.48, 1.7, 1.121, 110, 112, ROOF);
  addMark({ x: 2.55, y: 1.9, z: 111 }, 2, 2, '#ffe08a');
  addMark({ x: 2.1, y: 2.6, z: 111 }, 2, 2, '#ffe08a');
}

export default {
  name: 'Crooked tower',
  category: 'scenery',
  width: 3,
  depth: 3,
  height: 164,
  entrance: [3, 1],
  getVariant: getNightVariant,
  getLight: (_furniture, { isDark }) => (isDark ? createDoorLight([3.2, MIDDLE]) : null),
  build(shapes, variant) {
    const isLit = variant === 1;
    addWalls(shapes, BASE, 0, BASE_TOP, { wall: STONE, trim: shadeColour(STONE, -0.2) });
    addStones(shapes);
    addDoor(shapes, BASE, MIDDLE, '#6a4fb3', isLit);
    addSign(shapes, BASE, MIDDLE, 53, 'robe', COLOURS.navy);
    addLantern(shapes, BASE, 2.26, 34, isLit);
    addWindow(shapes, BASE, { face: 'right', middle: 1.45, bottom: 30, width: 0.55, height: 20 }, isLit);

    addWalls(shapes, UPPER, BASE_TOP, UPPER_TOP, { wall: PLASTER, trim: COLOURS.darkWood });
    addWindow(shapes, UPPER, { face: 'front', middle: 1.75, bottom: 82, width: 0.7, height: 15 }, isLit);
    addWindow(shapes, UPPER, { face: 'right', middle: 1.4, bottom: 82, width: 0.7, height: 15 }, isLit);
    addRoof(shapes);
  },
} satisfies SolidDefinition;
