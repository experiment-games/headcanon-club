import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import {
  addDoor,
  addGableRoof,
  addLantern,
  addPanel,
  addSign,
  createDoorLight,
  getNightVariant,
  type Walls,
} from '../buildingShape';
import {
  addBattlements,
  addColouredWindow,
  addConeRoof,
  addSlits,
  addStones,
  CASTLE_GLASS,
  CASTLE_ROOF,
  CASTLE_STONE,
  CASTLE_TRIM,
} from '../castleShape';
import type { ShapeBuilder, SolidDefinition } from '../definition';

const MIDDLE = 4.5;
const WALLS: Walls = { minX: 0.4, minY: 0.8, maxX: 4.7, maxY: 8.2 };
const WALL_TOP = 92;
const ROOF_HEIGHT = 64;

/** The part with the door, which stands in front of the rest. */
const PORCH: Walls = { minX: 4.4, minY: 3.3, maxX: 5.4, maxY: 5.7 };
const PORCH_TOP = 74;

/** The slender towers at both corners of the front. */
const TURRETS = [
  { x: 4.75, y: 0.9 },
  { x: 4.75, y: 8.1 },
];
const TURRET_RADIUS = 0.62;
const TURRET_TOP = 124;

const ROSE = { z: 116, radius: 0.62 };
const PETAL_COUNT = 8;

/** Adds a round window with a pane for every petal of a flower. */
function addRoseWindow(shapes: ShapeBuilder, isLit: boolean): void {
  const { startShape, addMark } = shapes;
  const { z, radius } = ROSE;

  /** Adds a circle, row by row. */
  const addDisc = (size: number, depth: number, colour: string) => {
    const height = Math.round(size * 16);

    for (let row = -height; row < height; row++) {
      const halfWidth = size * Math.sqrt(1 - ((row + 0.5) / height) ** 2);
      const place = { start: MIDDLE - halfWidth, end: MIDDLE + halfWidth, bottom: z + row, top: z + row + 1, depth };
      addPanel(shapes, WALLS, { face: 'front', ...place }, colour);
    }
  };

  startShape();
  addDisc(radius + 0.12, 0.05, CASTLE_TRIM);
  startShape();
  addDisc(radius, 0.08, '#2f2b4d');

  for (let i = 0; i < PETAL_COUNT; i++) {
    const angle = (i / PETAL_COUNT) * Math.PI * 2;
    const colour = CASTLE_GLASS[i % CASTLE_GLASS.length];
    const point = {
      x: WALLS.maxX + 0.08,
      y: MIDDLE + Math.cos(angle) * radius * 0.62,
      z: z + Math.sin(angle) * radius * 0.62 * 16,
    };
    addMark(point, 4, 4, isLit ? shadeColour(colour, 0.15) : shadeColour(colour, -0.15));
  }

  addMark({ x: WALLS.maxX + 0.08, y: MIDDLE, z }, 4, 4, COLOURS.mustard);
}

function addTurret(shapes: ShapeBuilder, place: { x: number; y: number }, isLit: boolean): void {
  const { startShape, addCylinder } = shapes;
  const { x, y } = place;
  startShape();
  addCylinder(x, y, TURRET_RADIUS + 0.08, 0, 7, CASTLE_TRIM);
  startShape();
  addCylinder(x, y, TURRET_RADIUS, 7, TURRET_TOP - 6, CASTLE_STONE);
  addSlits(shapes, place, TURRET_RADIUS, 40, isLit);
  addSlits(shapes, place, TURRET_RADIUS, 86, isLit);
  startShape();
  addCylinder(x, y, TURRET_RADIUS + 0.1, TURRET_TOP - 6, TURRET_TOP, CASTLE_TRIM);
  addConeRoof(shapes, place, TURRET_RADIUS + 0.2, TURRET_TOP, TURRET_TOP + 44);
}

export default {
  name: 'Castle hall',
  category: 'scenery',
  width: 6,
  depth: 9,
  height: 178,
  entrance: [6, 4],
  getVariant: getNightVariant,
  getLight: (_furniture, { isDark }) => (isDark ? createDoorLight([6.2, MIDDLE]) : null),
  build(shapes, variant) {
    const { startShape, addBox } = shapes;
    const isLit = variant === 1;

    startShape();
    addBox(WALLS.minX - 0.08, WALLS.minY - 0.08, 0, WALLS.maxX + 0.08, WALLS.maxY + 0.08, 8, CASTLE_TRIM);
    startShape();
    addBox(WALLS.minX, WALLS.minY, 8, WALLS.maxX, WALLS.maxY, WALL_TOP, CASTLE_STONE);
    addStones(shapes, WALLS, { bottom: 12, top: WALL_TOP - 4, count: 70, seed: 3 });

    for (const middle of [1.2, 2.4, 3.6]) {
      addColouredWindow(shapes, WALLS, { face: 'right', middle, bottom: 30, width: 0.6, height: 46 }, isLit);
    }

    for (const middle of [2.2, 6.8]) {
      addColouredWindow(shapes, WALLS, { face: 'front', middle, bottom: 30, width: 0.7, height: 46 }, isLit);
    }

    const roofColours = { roof: CASTLE_ROOF, wall: CASTLE_STONE, trim: CASTLE_TRIM };
    addGableRoof(shapes, WALLS, WALL_TOP, ROOF_HEIGHT, roofColours, { front: 0.12, back: 0, side: 0.15 });
    addRoseWindow(shapes, isLit);
    TURRETS.forEach((turret) => addTurret(shapes, turret, isLit));

    // Porch, with wide steps
    startShape();
    addBox(PORCH.maxX, MIDDLE - 1.1, 0, PORCH.maxX + 0.5, MIDDLE + 1.1, 3, CASTLE_TRIM);
    startShape();
    addBox(PORCH.minX, PORCH.minY, 0, PORCH.maxX, PORCH.maxY, PORCH_TOP - 3, CASTLE_STONE);
    addStones(shapes, PORCH, { bottom: 4, top: PORCH_TOP - 4, count: 14, seed: 9 });
    addBattlements(shapes, PORCH, PORCH_TOP, 8);
    addDoor(shapes, PORCH, MIDDLE, CASTLE_ROOF, isLit);
    addSign(shapes, PORCH, MIDDLE, 54, 'candle', COLOURS.navy);
    addLantern(shapes, PORCH, MIDDLE - 0.86, 34, isLit);
    addLantern(shapes, PORCH, MIDDLE + 0.86, 34, isLit);
  },
} satisfies SolidDefinition;
