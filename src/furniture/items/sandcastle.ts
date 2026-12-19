import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { ShapeBuilder, SolidDefinition } from '../definition';

const SAND = '#ecd19a';
const WET_SAND = '#cfae72';

const TOWERS = [
  { x: 0.28, y: 0.28, radius: 0.15, height: 16 },
  { x: 0.28, y: 0.74, radius: 0.13, height: 13 },
  { x: 0.72, y: 0.28, radius: 0.13, height: 12 },
  { x: 0.5, y: 0.5, radius: 0.17, height: 22 },
];

const SHELLS = [
  { x: 0.8, y: 0.72, colour: '#f7a8c4' },
  { x: 0.66, y: 0.86, colour: '#fffdf6' },
  { x: 0.9, y: 0.5, colour: '#8fd3e8' },
];

/** Adds a tower like one out of a bucket: a bit narrower at the top, with a rim and small teeth. */
function addTower(
  { startShape, addCylinder, addBox }: ShapeBuilder,
  { x, y, radius, height }: (typeof TOWERS)[number],
) {
  startShape();
  addCylinder(x, y, radius, 3, height, SAND, { taper: 0.025 });
  startShape();
  addCylinder(x, y, radius, height, height + 2, shadeColour(SAND, 0.12));

  for (const [offsetX, offsetY] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    const toothX = x + offsetX * (radius - 0.04);
    const toothY = y + offsetY * (radius - 0.04);
    startShape();
    addBox(toothX - 0.035, toothY - 0.035, height + 2, toothX + 0.035, toothY + 0.035, height + 4, SAND);
  }
}

export default {
  name: 'Sandcastle',
  category: 'fun',
  searchWords: 'pirate beach sand bucket shells',
  foundAt: 'treasure',
  width: 1,
  depth: 1,
  build(shapes) {
    const { startShape, addBall, addBox, addMark } = shapes;
    startShape();
    addBall({ x: 0.5, y: 0.5, z: 0 }, { x: 0.49, y: 0.49, z: 4 }, WET_SAND, { minZ: 0 });
    startShape();
    addBox(0.24, 0.24, 2, 0.74, 0.76, 9, SAND, { taper: 0.02 });
    addMark({ x: 0.74, y: 0.52, z: 5 }, 3, 4, shadeColour(WET_SAND, -0.35));
    TOWERS.forEach((tower) => addTower(shapes, tower));

    // Flag on the highest tower
    startShape();
    addBox(0.47, 0.47, 23, 0.53, 0.53, 36, COLOURS.darkWood);
    startShape();
    addBox(0.48, 0.53, 30, 0.52, 0.74, 35, COLOURS.coral, { taper: [0, 0.02] });

    for (const { x, y, colour } of SHELLS) {
      startShape();
      addBall({ x, y, z: 1.5 }, { x: 0.06, y: 0.06, z: 1.6 }, colour);
    }
  },
} satisfies SolidDefinition;
