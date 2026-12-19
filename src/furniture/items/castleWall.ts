import { addBattlements, addStones, CASTLE_STONE, CASTLE_TRIM } from '../castleShape';
import type { SolidDefinition } from '../definition';

const WALLS = { minX: 0.2, minY: 0, maxX: 0.76, maxY: 3 };
const TOP = 54;

export default {
  name: 'Castle wall',
  category: 'scenery',
  isBuilding: true,
  width: 1,
  depth: 3,
  height: 66,
  build(shapes) {
    const { startShape, addBox } = shapes;
    const { minX, minY, maxX, maxY } = WALLS;
    startShape();
    addBox(minX - 0.08, minY, 0, maxX + 0.08, maxY, 5, CASTLE_TRIM);
    startShape();
    addBox(minX, minY, 5, maxX, maxY, TOP - 3, CASTLE_STONE);
    addStones(shapes, WALLS, { bottom: 8, top: TOP - 6, count: 16, seed: 21 });
    addBattlements(shapes, WALLS, TOP, 8);

    // A buttress where it meets the next piece, which would be a bare seam otherwise
    startShape();
    addBox(maxX - 0.1, minY, 0, maxX + 0.2, minY + 0.42, 22, CASTLE_STONE);
    addBox(maxX - 0.1, minY, 22, maxX + 0.2, minY + 0.42, 34, CASTLE_STONE, { taper: [0.13, 0] });
    startShape();
    addBox(maxX - 0.1, minY, 0, maxX + 0.24, minY + 0.44, 5, CASTLE_TRIM);
  },
} satisfies SolidDefinition;
