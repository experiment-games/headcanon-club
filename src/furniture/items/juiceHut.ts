import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import { getTileNumber } from '../../random';
import { MIXES } from '../blenderContents';
import {
  addHipRoof,
  addLantern,
  addPanel,
  addSign,
  createDoorLight,
  getNightVariant,
  type Walls,
} from '../buildingShape';
import { BAMBOO } from '../counterShape';
import type { ShapeBuilder, SolidDefinition } from '../definition';

const WALLS: Walls = { minX: 0.3, minY: 0.3, maxX: 1.3, maxY: 3.7 };
const WALL_TOP = 46;
const THATCH = '#d9b25f';
const INSIDE = '#6a4530';

/** The open front, with shelves in it. */
const OPENING = { start: 0.75, end: 3.25, bottom: 20, top: 42 };
const SHELVES = [21, 31];
const GLASSES_PER_SHELF = 8;

const POLE_STEP = 0.2;
const FRINGE_STEP = 0.14;

/** The colours of the lamps along the roof. */
const LAMPS = ['#ff9aa8', '#ffe08a', '#9fe8c8', '#a9d4ff'];

/** Adds a wall of bamboo poles, with ropes that tie them together. */
function addBambooWalls(shapes: ShapeBuilder): void {
  const { startShape, addBox, addCylinder } = shapes;
  const { minX, minY, maxX, maxY } = WALLS;
  startShape();
  addBox(minX, minY, 0, maxX, maxY, WALL_TOP, shadeColour(BAMBOO, -0.12));
  startShape();

  for (let y = minY + POLE_STEP / 2; y < maxY; y += POLE_STEP) {
    const isInOpening = y > OPENING.start && y < OPENING.end;
    addCylinder(maxX, y, 0.085, 0, isInOpening ? OPENING.bottom - 2 : WALL_TOP, BAMBOO);
  }

  for (let x = minX + POLE_STEP / 2; x < maxX; x += POLE_STEP) {
    addCylinder(x, maxY, 0.085, 0, WALL_TOP, shadeColour(BAMBOO, -0.04));
  }

  startShape();
  addBox(minX - 0.02, maxY + 0.05, 12, maxX + 0.02, maxY + 0.11, 14, '#e3cd9d');
}

/** Adds shelves behind the opening, with a juice in every colour. */
function addShelves(shapes: ShapeBuilder): void {
  const { startShape } = shapes;
  const colours = Object.values(MIXES).map(({ colour }) => colour);
  startShape();
  addPanel(shapes, WALLS, { face: 'front', ...OPENING, depth: 0.02 }, INSIDE);

  for (const [row, z] of SHELVES.entries()) {
    startShape();
    addPanel(
      shapes,
      WALLS,
      { face: 'front', start: OPENING.start, end: OPENING.end, bottom: z, top: z + 1.5, depth: 0.14 },
      COLOURS.wood,
    );

    for (let i = 0; i < GLASSES_PER_SHELF; i++) {
      const start = OPENING.start + 0.12 + i * 0.3;
      const juice = { start, end: start + 0.13, bottom: z + 1.5, top: z + 6.5 };
      startShape();
      addPanel(shapes, WALLS, { face: 'front', ...juice, depth: 0.12 }, colours[(i + row * 2) % colours.length]);
    }
  }

  // Counter below the opening
  startShape();
  const counter = {
    start: OPENING.start - 0.12,
    end: OPENING.end + 0.12,
    bottom: OPENING.bottom - 3,
    top: OPENING.bottom,
  };
  addPanel(shapes, WALLS, { face: 'front', ...counter, depth: 0.22 }, COLOURS.wood);
}

/** Adds straw that hangs down from the edge of the roof, in front and at the side. */
function addFringe({ startShape, addBox }: ShapeBuilder): void {
  const { minX, minY, maxX, maxY } = WALLS;
  const edge = { x: maxX + 0.2, y: maxY + 0.2 };
  startShape();

  for (let i = 0; minY - 0.2 + i * FRINGE_STEP < edge.y; i++) {
    const y = minY - 0.2 + i * FRINGE_STEP;
    const drop = 3 + Math.floor(getTileNumber(i, 0, 61) * 4);
    addBox(
      edge.x - 0.03,
      y,
      WALL_TOP - drop,
      edge.x + 0.02,
      y + FRINGE_STEP,
      WALL_TOP + 1,
      shadeColour(THATCH, (i % 3) * 0.06 - 0.12),
    );
  }

  for (let i = 0; minX - 0.2 + i * FRINGE_STEP < edge.x; i++) {
    const x = minX - 0.2 + i * FRINGE_STEP;
    const drop = 3 + Math.floor(getTileNumber(i, 1, 61) * 4);
    addBox(
      x,
      edge.y - 0.03,
      WALL_TOP - drop,
      x + FRINGE_STEP,
      edge.y + 0.02,
      WALL_TOP + 1,
      shadeColour(THATCH, (i % 3) * 0.06 - 0.16),
    );
  }
}

function addLamps({ startShape, addBall }: ShapeBuilder, isLit: boolean): void {
  for (let i = 0; i < 9; i++) {
    const place = { x: WALLS.maxX + 0.24, y: WALLS.minY + 0.05 + i * 0.42, z: 41 - (i % 2) * 2 };
    const colour = LAMPS[i % LAMPS.length];
    startShape();
    addBall(place, { x: 0.06, y: 0.06, z: 1.6 }, isLit ? colour : shadeColour(colour, -0.12), {}, undefined);
  }
}

export default {
  name: 'Juice hut',
  category: 'scenery',
  width: 2,
  depth: 4,
  height: 92,
  isBuilding: true,
  getVariant: getNightVariant,
  getLight: (_furniture, { isDark }) => (isDark ? createDoorLight([1.8, 2]) : null),
  build(shapes, variant) {
    const isLit = variant === 1;
    addBambooWalls(shapes);
    addShelves(shapes);
    addHipRoof(shapes, WALLS, WALL_TOP, 24, THATCH);
    addFringe(shapes);
    addLamps(shapes, isLit);
    addSign(shapes, { ...WALLS, maxX: WALLS.maxX + 0.16 }, 2, WALL_TOP + 4, 'orangeJuice', '#2f8f8a');
    addLantern(shapes, WALLS, 0.5, 24, isLit);
    addLantern(shapes, WALLS, 3.5, 24, isLit);
  },
} satisfies SolidDefinition;
