import { COLOURS } from '../../drawing/palette';
import { getNightVariant } from '../buildingShape';
import { addConeRoof, addSlits, CASTLE_STONE, CASTLE_TRIM } from '../castleShape';
import type { SolidDefinition } from '../definition';

const MIDDLE = { x: 1.5, y: 1.5 };
const RADIUS = 1.2;
const TOP = 96;
const ROOF_TOP = 148;

export default {
  name: 'Castle tower',
  category: 'scenery',
  isBuilding: true,
  width: 3,
  depth: 3,
  height: 168,
  getVariant: getNightVariant,
  build(shapes, variant) {
    const { startShape, addCylinder, addBox } = shapes;
    const { x, y } = MIDDLE;
    const isLit = variant === 1;
    startShape();
    addCylinder(x, y, RADIUS + 0.12, 0, 7, CASTLE_TRIM, { taper: 0.06 });
    startShape();
    addCylinder(x, y, RADIUS, 7, TOP - 12, CASTLE_STONE);

    for (const bottom of [26, 56]) {
      addSlits(shapes, MIDDLE, RADIUS, bottom, isLit);
    }

    // The top is wider, with a band below it
    startShape();
    addCylinder(x, y, RADIUS, TOP - 12, TOP - 8, CASTLE_TRIM, { taper: -0.14 });
    startShape();
    addCylinder(x, y, RADIUS + 0.14, TOP - 8, TOP, CASTLE_STONE);
    addConeRoof(shapes, MIDDLE, RADIUS + 0.26, TOP, ROOF_TOP);

    // Flag
    startShape();
    addCylinder(x, y, 0.03, ROOF_TOP, ROOF_TOP + 17, COLOURS.metal);
    startShape();
    addBox(x - 0.02, y, ROOF_TOP + 8, x + 0.02, y + 0.5, ROOF_TOP + 16, COLOURS.coral, { taper: [0, 0.04] });
  },
} satisfies SolidDefinition;
