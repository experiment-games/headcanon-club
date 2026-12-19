import { TILE_LENGTH } from '../../config';
import { mixColours, shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import { addSign, createDoorLight, getNightVariant } from '../buildingShape';
import type { ShapeBuilder, SolidDefinition } from '../definition';

const FRAME = '#fffdf6';
const BRICK = shadeColour(COLOURS.pot, 0.08);
const WALLS = { minX: 0.35, minY: 0.35, maxX: 3.5, maxY: 4.65 };
const PLINTH_TOP = 11;
const WALL_TOP = 50;
const ROOF_TOP = 76;
const MIDDLE = 2.5;
const PLANT_COUNT = 11;
const FLOWER_COLOURS = [COLOURS.coral, COLOURS.mustard, '#f7a8c4'];

/** Where the upright bars are: along the front, and along both sides. */
const FRONT_BARS = [WALLS.minY, 1.08, 1.8, 3.12, 3.84, WALLS.maxY - 0.08];
const SIDE_BARS = [WALLS.minX, 0.96, 1.6, 2.24, 2.86];

/** The raised part along the ridge, which lets out the heat. */
const LANTERN = { minX: 0.85, maxX: 3.0, reach: 0.5, bottom: ROOF_TOP - 8, top: ROOF_TOP + 4, peak: ROOF_TOP + 11 };

function addPlants({ startShape, addBall }: ShapeBuilder): void {
  for (let i = 0; i < PLANT_COUNT; i++) {
    const centre = { x: 0.9 + ((i * 7) % 5) * 0.5, y: 0.8 + i * 0.34, z: 20 + ((i * 5) % 4) * 7 };
    const flower = { ...centre, x: centre.x + 0.28, z: centre.z + 5 };
    startShape();
    addBall(centre, { x: 0.36, y: 0.36, z: 9 }, mixColours(COLOURS.leaf, COLOURS.lightLeaf, (i % 4) / 3));
    startShape();
    addBall(flower, { x: 0.09, y: 0.09, z: 2.2 }, FLOWER_COLOURS[i % FLOWER_COLOURS.length]);
  }
}

/** Adds the low wall of bricks that the glass stands on. */
function addPlinth({ startShape, addBox }: ShapeBuilder): void {
  const { minX, minY, maxX, maxY } = WALLS;
  startShape();
  addBox(minX - 0.06, minY - 0.06, 0, maxX + 0.06, maxY + 0.06, PLINTH_TOP - 2, BRICK);

  for (const z of [3, 6]) {
    addBox(minX - 0.065, minY - 0.065, z, maxX + 0.065, maxY + 0.065, z + 0.6, shadeColour(BRICK, -0.22));
  }

  startShape();
  addBox(minX - 0.09, minY - 0.09, PLINTH_TOP - 2, maxX + 0.09, maxY + 0.09, PLINTH_TOP, FRAME);
}

/** Adds the bars between the panes of the walls. */
function addWallBars({ startShape, addBox }: ShapeBuilder): void {
  const { minX, minY, maxX, maxY } = WALLS;
  startShape();

  for (const y of FRONT_BARS) {
    addBox(maxX - 0.04, y, PLINTH_TOP, maxX + 0.04, y + 0.08, WALL_TOP, FRAME);
  }

  for (const x of [...SIDE_BARS, maxX - 0.08]) {
    addBox(x, maxY - 0.04, PLINTH_TOP, x + 0.08, maxY + 0.04, WALL_TOP, FRAME);
    addBox(x, minY - 0.04, PLINTH_TOP, x + 0.08, minY + 0.04, WALL_TOP, FRAME);
  }

  for (const z of [32, WALL_TOP - 2]) {
    const height = z === 32 ? 1.5 : 3;
    addBox(minX, maxY - 0.04, z, maxX + 0.06, maxY + 0.06, z + height, FRAME);
    addBox(minX, minY - 0.06, z, maxX + 0.06, minY + 0.04, z + height, FRAME);
  }

  addBox(maxX - 0.04, minY, WALL_TOP - 2, maxX + 0.06, maxY, WALL_TOP + 1, FRAME);
}

/** Adds the bars that lie on both sides of the roof, and the beam along its ridge. */
function addRoofBars({ startShape, addBox, turnParts }: ShapeBuilder): void {
  const halfDepth = MIDDLE - WALLS.minY;
  const rise = (ROOF_TOP - WALL_TOP) / TILE_LENGTH;
  const angle = (Math.atan2(rise, halfDepth) * 180) / Math.PI;
  const length = Math.hypot(rise, halfDepth);
  startShape();

  for (const side of [-1, 1]) {
    const start = side < 0 ? MIDDLE - length : MIDDLE;

    turnParts({ x: 0, y: MIDDLE, z: ROOF_TOP }, { sideways: -side * angle }, () => {
      for (const x of [...SIDE_BARS, WALLS.maxX - 0.08]) {
        addBox(x, start, ROOF_TOP - 0.5, x + 0.08, start + length, ROOF_TOP + 1, FRAME);
      }
    });
  }
}

function addLantern({ startShape, addBox, addGlass, addCylinder, addBall }: ShapeBuilder, glass: string): void {
  const { minX, maxX, reach, bottom, top, peak } = LANTERN;
  addGlass(minX, MIDDLE - reach, bottom, maxX, MIDDLE + reach, top, glass, 0.45);
  addGlass(minX, MIDDLE - reach, top, maxX, MIDDLE + reach, peak, glass, 0.55, { taper: [0, reach - 0.02] });
  startShape();

  for (const x of [minX, (minX + maxX) / 2 - 0.03, maxX - 0.06]) {
    for (const y of [MIDDLE - reach, MIDDLE + reach - 0.06]) {
      addBox(x, y, bottom, x + 0.06, y + 0.06, top, FRAME);
    }
  }

  addBox(minX - 0.04, MIDDLE - reach - 0.04, top - 1, maxX + 0.04, MIDDLE + reach + 0.04, top + 1, FRAME);
  addBox(minX - 0.04, MIDDLE - 0.05, peak - 1, maxX + 0.04, MIDDLE + 0.05, peak + 1, FRAME);

  for (const x of [minX, maxX]) {
    startShape();
    addCylinder(x, MIDDLE, 0.03, peak, peak + 6, FRAME);
    addBall({ x, y: MIDDLE, z: peak + 7 }, { x: 0.08, y: 0.08, z: 1.8 }, COLOURS.leaf);
  }
}

/** Adds the glass door with its step, and a clipped bush in a pot on each side. */
function addEntrance({ startShape, addBox, addCylinder, addBall }: ShapeBuilder): void {
  const { maxX } = WALLS;
  startShape();
  addBox(maxX, MIDDLE - 0.8, 0, maxX + 0.28, MIDDLE + 0.8, 3, '#c9c6d6');
  startShape();

  for (const y of [MIDDLE - 0.62, MIDDLE - 0.04, MIDDLE + 0.54]) {
    addBox(maxX, y, 3, maxX + 0.08, y + 0.08, 46, COLOURS.leaf);
  }

  addBox(maxX, MIDDLE - 0.62, 43, maxX + 0.09, MIDDLE + 0.62, 46, COLOURS.leaf);
  addBox(maxX, MIDDLE - 0.62, 3, maxX + 0.09, MIDDLE + 0.62, 12, COLOURS.leaf);

  for (const y of [MIDDLE - 1.2, MIDDLE + 1.2]) {
    startShape();
    addCylinder(maxX + 0.26, y, 0.14, 0, 7, COLOURS.pot, { taper: -0.04 });
    startShape();
    addCylinder(maxX + 0.26, y, 0.03, 7, 13, COLOURS.darkWood);
    startShape();
    addBall({ x: maxX + 0.26, y, z: 18 }, { x: 0.2, y: 0.2, z: 6 }, COLOURS.leaf);
  }
}

export default {
  name: 'Glasshouse',
  category: 'scenery',
  width: 4,
  depth: 5,
  height: 104,
  entrance: [4, 2],
  getVariant: getNightVariant,
  getLight: (_furniture, { isDark }) => (isDark ? createDoorLight([4.2, MIDDLE]) : null),
  build(shapes, variant) {
    const { minX, minY, maxX, maxY } = WALLS;
    const glass = variant === 1 ? '#ffe9a6' : '#cdeef5';
    addPlinth(shapes);
    addPlants(shapes);
    shapes.addGlass(minX, minY, PLINTH_TOP, maxX, maxY, WALL_TOP, glass, 0.4);
    shapes.addGlass(minX, minY, WALL_TOP, maxX, maxY, ROOF_TOP, glass, 0.5, {
      taper: [0, (maxY - minY) / 2 - 0.02],
    });
    addWallBars(shapes);
    addRoofBars(shapes);
    addLantern(shapes, glass);
    addEntrance(shapes);
    addSign(shapes, WALLS, MIDDLE, WALL_TOP, 'flower', COLOURS.navy);
  },
} satisfies SolidDefinition;
