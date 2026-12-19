import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import {
  addDoor,
  addGableRoof,
  addLantern,
  addSign,
  addWalls,
  addWindow,
  createDoorLight,
  getNightVariant,
  type Walls,
} from '../buildingShape';
import type { ShapeBuilder, SolidDefinition } from '../definition';

// A small shop with a wand as high as the house, which sticks out of its roof.

const WALLS: Walls = { minX: 0.5, minY: 0.32, maxX: 2.4, maxY: 2.68 };
const WALL_TOP = 74;
const MIDDLE = 1.5;
const PLASTER = '#f6dfc9';
const ROOF = '#2f9a94';
const STAR = '#ffd75e';

/** The wand goes through the roof here, and leans to the side. */
const WAND = { x: 1.35, y: 1.62, bottom: 84, top: 146, lean: -9 };
const STAR_POINTS = 5;

function addGiantWand({ startShape, addCylinder, addBox, addBall, turnParts }: ShapeBuilder): void {
  const { x, y, bottom, top, lean } = WAND;
  const star = { x, y, z: top + 8 };

  turnParts({ x, y, z: bottom }, { sideways: lean }, () => {
    startShape();
    addCylinder(x, y, 0.17, bottom, top, '#8a5a3c', { taper: 0.05 });

    for (const z of [bottom + 34, top - 5]) {
      startShape();
      addCylinder(x, y, 0.19, z, z + 4, COLOURS.mustard);
    }

    startShape();
    addBall(star, { x: 0.22, y: 0.36, z: 7 }, STAR);
  });

  for (let i = 0; i < STAR_POINTS; i++) {
    turnParts({ x, y, z: bottom }, { sideways: lean }, () =>
      turnParts(star, { sideways: (i * 360) / STAR_POINTS }, () =>
        addBox(x - 0.16, y - 0.24, star.z, x + 0.16, y + 0.24, star.z + 17, STAR, {
          taper: [0.12, 0.22],
          isGlowing: true,
        }),
      ),
    );
  }
}

export default {
  name: 'Wand shop',
  category: 'scenery',
  width: 3,
  depth: 3,
  height: 176,
  entrance: [3, 1],
  getVariant: getNightVariant,
  getLight: (_furniture, { isDark }) => (isDark ? createDoorLight([3.2, MIDDLE]) : null),
  build(shapes, variant) {
    const isLit = variant === 1;
    addWalls(shapes, WALLS, 0, WALL_TOP, { wall: PLASTER, trim: COLOURS.darkWood });

    // Beams on the corners
    for (const y of [WALLS.minY - 0.02, WALLS.maxY - 0.14]) {
      shapes.startShape();
      shapes.addBox(WALLS.maxX - 0.14, y, 6, WALLS.maxX + 0.02, y + 0.16, WALL_TOP - 3, COLOURS.darkWood);
    }

    addDoor(shapes, WALLS, MIDDLE, '#d9578f', isLit);
    addSign(shapes, WALLS, MIDDLE, 54, 'wand', COLOURS.navy);
    addLantern(shapes, WALLS, 0.6, 36, isLit);
    addLantern(shapes, WALLS, 2.4, 36, isLit);
    addWindow(shapes, WALLS, { face: 'left', middle: 1.45, bottom: 24, width: 0.9, height: 26 }, isLit);
    addGableRoof(shapes, WALLS, WALL_TOP, 34, {
      roof: ROOF,
      wall: shadeColour(PLASTER, -0.04),
      trim: COLOURS.darkWood,
    });
    addGiantWand(shapes);
  },
} satisfies SolidDefinition;
