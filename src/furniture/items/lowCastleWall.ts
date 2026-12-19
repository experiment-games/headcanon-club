import { addBattlements, addStones, CASTLE_STONE } from '../castleShape';
import type { SolidDefinition } from '../definition';

const WALLS = { minX: 0.26, minY: 0, maxX: 0.72, maxY: 3 };
const TOP = 13;

/** For the front of a place, where a high wall would hide who is behind it. */
export default {
  name: 'Low castle wall',
  category: 'scenery',
  isBuilding: true,
  width: 1,
  depth: 3,
  build(shapes) {
    const { minX, minY, maxX, maxY } = WALLS;
    shapes.startShape();
    shapes.addBox(minX, minY, 0, maxX, maxY, TOP - 3, CASTLE_STONE);
    addStones(shapes, WALLS, { bottom: 1, top: TOP - 3, count: 8, seed: 5 });
    addBattlements(shapes, WALLS, TOP, 5);
  },
} satisfies SolidDefinition;
