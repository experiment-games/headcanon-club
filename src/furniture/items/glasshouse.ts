import { mixColours } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import { addSign, createDoorLight, getNightVariant } from '../buildingShape';
import type { SolidDefinition } from '../definition';

const FRAME = '#fffdf6';
const WALLS = { minX: 0.35, minY: 0.35, maxX: 3.5, maxY: 4.65 };
const WALL_TOP = 50;
const ROOF_TOP = 76;
const MIDDLE = 2.5;
const PLANT_COUNT = 11;
const FLOWER_COLOURS = [COLOURS.coral, COLOURS.mustard, '#f7a8c4'];

export default {
  name: 'Glasshouse',
  category: 'scenery',
  width: 4,
  depth: 5,
  height: 90,
  entrance: [4, 2],
  getVariant: getNightVariant,
  getLight: (_furniture, { isDark }) => (isDark ? createDoorLight([4.2, MIDDLE]) : null),
  build({ startShape, addBox, addBall, addGlass, ...shapes }, variant) {
    const { minX, minY, maxX, maxY } = WALLS;
    const glass = variant === 1 ? '#ffe9a6' : '#cdeef5';
    startShape();
    addBox(minX - 0.06, minY - 0.06, 0, maxX + 0.06, maxY + 0.06, 8, '#a7a5b8');

    // Plants behind the glass
    for (let i = 0; i < PLANT_COUNT; i++) {
      const centre = { x: 0.9 + ((i * 7) % 5) * 0.5, y: 0.8 + i * 0.34, z: 18 + ((i * 5) % 4) * 7 };
      const flower = { ...centre, x: centre.x + 0.28, z: centre.z + 5 };
      startShape();
      addBall(centre, { x: 0.36, y: 0.36, z: 9 }, mixColours(COLOURS.leaf, COLOURS.lightLeaf, (i % 4) / 3));
      startShape();
      addBall(flower, { x: 0.09, y: 0.09, z: 2.2 }, FLOWER_COLOURS[i % FLOWER_COLOURS.length]);
    }

    addGlass(minX, minY, 8, maxX, maxY, WALL_TOP, glass, 0.4);
    addGlass(minX, minY, WALL_TOP, maxX, maxY, ROOF_TOP, glass, 0.5, { taper: [0, (maxY - minY) / 2 - 0.02] });

    // Frame along the front and both sides
    startShape();

    for (const y of [minY, 1.42, 3.5, maxY - 0.08]) {
      addBox(maxX - 0.04, y, 8, maxX + 0.04, y + 0.08, WALL_TOP, FRAME);
    }

    for (const x of [minX, 1.4, 2.45]) {
      addBox(x, maxY - 0.04, 8, x + 0.08, maxY + 0.04, WALL_TOP, FRAME);
      addBox(x, minY - 0.04, 8, x + 0.08, minY + 0.04, WALL_TOP, FRAME);
    }

    addBox(maxX - 0.04, minY, WALL_TOP - 2, maxX + 0.06, maxY, WALL_TOP + 1, FRAME);
    addBox(minX, maxY - 0.04, WALL_TOP - 2, maxX + 0.06, maxY + 0.06, WALL_TOP + 1, FRAME);
    addBox(minX, minY - 0.06, WALL_TOP - 2, maxX + 0.06, minY + 0.04, WALL_TOP + 1, FRAME);
    addBox(minX, MIDDLE - 0.06, ROOF_TOP - 1, maxX + 0.04, MIDDLE + 0.06, ROOF_TOP + 2, FRAME);

    // Glass door with a step
    startShape();
    addBox(maxX, MIDDLE - 0.8, 0, maxX + 0.28, MIDDLE + 0.8, 3, '#c9c6d6');
    startShape();

    for (const y of [MIDDLE - 0.62, MIDDLE - 0.04, MIDDLE + 0.54]) {
      addBox(maxX, y, 3, maxX + 0.08, y + 0.08, 46, COLOURS.leaf);
    }

    addBox(maxX, MIDDLE - 0.62, 43, maxX + 0.09, MIDDLE + 0.62, 46, COLOURS.leaf);
    addBox(maxX, MIDDLE - 0.62, 3, maxX + 0.09, MIDDLE + 0.62, 12, COLOURS.leaf);

    const builder = { startShape, addBox, addBall, addGlass, ...shapes };
    addSign(builder, WALLS, MIDDLE, WALL_TOP, 'flower', COLOURS.navy);
  },
} satisfies SolidDefinition;
