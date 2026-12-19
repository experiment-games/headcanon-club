import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import { addGableRoof, addSign, createDoorLight, type Walls } from '../buildingShape';
import { CASTLE_ROOF, CASTLE_TRIM } from '../castleShape';
import type { ShapeBuilder, SolidDefinition } from '../definition';

const WALLS: Walls = { minX: 0.3, minY: 0.35, maxX: 2.5, maxY: 4.65 };
const WALL_TOP = 46;
const PLANK = '#a5734a';
const INSIDE = shadeColour(PLANK, -0.35);

/** Where the brooms stand along the back, and the colour of the ribbon around each. */
const BROOMS = [
  { y: 0.9, ribbon: COLOURS.coral },
  { y: 1.5, ribbon: COLOURS.teal },
  { y: 2.1, ribbon: COLOURS.mustard },
  { y: 2.9, ribbon: '#e2559a' },
  { y: 3.5, ribbon: COLOURS.navy },
  { y: 4.1, ribbon: COLOURS.lightLeaf },
];

/** Adds a broom that stands on its brush. */
function addBroom({ startShape, addCylinder }: ShapeBuilder, y: number, ribbon: string): void {
  const x = 1.9;
  startShape();
  addCylinder(x, y, 0.19, 2, 12, '#e0b050', { taper: 0.1 });
  startShape();
  addCylinder(x, y, 0.1, 12, 15, ribbon);
  startShape();
  addCylinder(x, y, 0.04, 15, 40, COLOURS.wood);
}

export default {
  name: 'Broom shed',
  category: 'scenery',
  isBuilding: true,
  width: 3,
  depth: 5,
  height: 90,
  givesThing: 'broom',
  useTile: [3, 2],
  getLight: (_furniture, { isDark }) => (isDark ? createDoorLight([2.6, 2.5]) : null),
  build(shapes) {
    const { startShape, addBox } = shapes;
    const { minX, minY, maxX, maxY } = WALLS;

    // Floor, and walls on three sides
    startShape();
    addBox(minX, minY, 0, maxX + 0.1, maxY, 2, CASTLE_TRIM);
    startShape();
    addBox(minX, minY, 2, minX + 0.12, maxY, WALL_TOP, INSIDE);

    for (const y of [minY, maxY - 0.12]) {
      startShape();
      addBox(minX, y, 2, maxX, y + 0.12, WALL_TOP, PLANK);
    }

    // A rack with the brooms
    startShape();
    addBox(1.74, minY + 0.12, 26, 1.84, maxY - 0.12, 29, COLOURS.darkWood);
    BROOMS.forEach(({ y, ribbon }) => addBroom(shapes, y, ribbon));

    for (const y of [minY, maxY - 0.16]) {
      startShape();
      addBox(maxX - 0.12, y, 2, maxX + 0.04, y + 0.16, WALL_TOP, COLOURS.darkWood);
    }

    startShape();
    addBox(maxX - 0.12, minY, WALL_TOP - 4, maxX + 0.04, maxY, WALL_TOP, COLOURS.darkWood);
    addGableRoof(shapes, WALLS, WALL_TOP, 32, { roof: CASTLE_ROOF, wall: PLANK, trim: COLOURS.darkWood });
    addSign(shapes, WALLS, 2.5, WALL_TOP + 3, 'broom', COLOURS.navy);
  },
} satisfies SolidDefinition;
