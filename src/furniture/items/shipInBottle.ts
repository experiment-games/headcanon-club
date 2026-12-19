import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';
import { addLegs } from '../legShape';

const TOP = 15;
const BOTTLE = { minX: 0.3, maxX: 0.7, minY: 0.04, maxY: 0.74, bottom: TOP + 2, top: TOP + 15 };
const SAIL = '#fffdf6';
const SEA = '#3f8fd0';
const CORK = '#d9a870';

export default {
  name: 'Ship in a bottle',
  category: 'decoration',
  searchWords: 'pirate boat glass sail table',
  foundAt: 'treasure',
  width: 1,
  depth: 1,
  build(shapes) {
    const { startShape, addBox, addGlass } = shapes;
    const { minX, maxX, minY, maxY, bottom, top } = BOTTLE;
    addLegs(
      shapes,
      { minX: 0.16, minY: 0.1, maxX: 0.84, maxY: 0.9 },
      { height: TOP - 2, thickness: 0.1, colour: COLOURS.darkWood },
    );
    startShape();
    addBox(0.1, 0.05, TOP - 2, 0.9, 0.95, TOP, COLOURS.wood, { bevel: 0.02 });

    // Two blocks that keep the bottle from rolling away
    for (const y of [0.14, 0.56]) {
      startShape();
      addBox(0.24, y, TOP, 0.76, y + 0.08, TOP + 3, COLOURS.darkWood);
    }

    // The sea, with a ship on it
    startShape();
    addBox(minX + 0.05, minY + 0.04, bottom + 1, maxX - 0.05, maxY - 0.04, bottom + 3, SEA);
    startShape();
    addBox(0.44, 0.16, bottom + 3, 0.56, 0.6, bottom + 5, COLOURS.wood, { taper: [-0.02, -0.03] });

    for (const [y, height] of [
      [0.27, 5],
      [0.45, 6],
    ]) {
      startShape();
      addBox(0.49, y - 0.02, bottom + 5, 0.52, y + 0.02, bottom + 6 + height, COLOURS.darkWood);
      startShape();
      addBox(0.46, y - 0.07, bottom + 6, 0.5, y + 0.08, bottom + 5 + height, SAIL, { taper: [0, 0.02] });
    }

    startShape();
    addGlass(minX, minY, bottom, maxX, maxY, top, '#bfe6e0', 0.24, { chamfer: 0.1 });
    startShape();
    addGlass(0.42, maxY, bottom + 4, 0.58, maxY + 0.14, bottom + 9, '#bfe6e0', 0.4);
    startShape();
    addBox(0.44, maxY + 0.12, bottom + 4.5, 0.56, maxY + 0.2, bottom + 8.5, CORK);
  },
} satisfies SolidDefinition;
