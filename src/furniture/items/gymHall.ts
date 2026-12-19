import { shadeColour } from '../../drawing/colour';
import { BASKETBALL, COLOURS } from '../../drawing/palette';
import { addDoor, addPanel, addSign, addWalls, addWindow, createDoorLight, getNightVariant } from '../buildingShape';
import type { ShapeBuilder, SolidDefinition } from '../definition';

const WALLS = { minX: 0.35, minY: 0.35, maxX: 4.5, maxY: 4.65 };
const WALL_TOP = 58;
const WALL = '#dfe6f4';
const WHITE = '#fffdf6';
const WINDOW = { bottom: 26, width: 1, height: 22 };
const MIDDLE = 2.5;
const ROOF = '#5b86c9';
const ROOF_HEIGHT = 30;
const ROOF_STEPS = 10;
const ROOF_REACH = MIDDLE - WALLS.minY + 0.12;

/** Where the ribs of the roof start, from the back to the front. */
const RIBS = [0.22, 1.25, 2.28, 3.31, 4.34];
const RIB_WIDTH = 0.16;

/** How large the round window in the front is, as a part of the roof above it. */
const FAN_SIZE = 0.74;
const FAN_BARS = [-1.1, -0.62, 0.62, 1.1];

/** The painted lines around the hall: where they start, and their colour. */
const LINES: [bottom: number, colour: string][] = [
  [9, COLOURS.coral],
  [14, COLOURS.mustard],
];

/** How wide a round shape is at a part of its height, as a part of its width at the bottom. */
function getArchWidth(part: number): number {
  return Math.sqrt(Math.max(0.02, 1 - part * part));
}

/** Adds half of an upright cylinder that lies on its side, from the back to the front. */
function addArch(
  { addBox }: ShapeBuilder,
  [minX, maxX]: [number, number],
  reach: number,
  height: number,
  colour: string,
  isGlowing = false,
): void {
  for (let i = 0; i < ROOF_STEPS; i++) {
    const width = reach * getArchWidth(i / ROOF_STEPS);
    const taper = width - reach * getArchWidth((i + 1) / ROOF_STEPS);
    const bottom = WALL_TOP + (i * height) / ROOF_STEPS;
    const stepColour = isGlowing ? colour : shadeColour(colour, i * 0.015);
    addBox(minX, MIDDLE - width, bottom, maxX, MIDDLE + width, bottom + height / ROOF_STEPS, stepColour, {
      taper: [0, taper],
      isGlowing,
    });
  }
}

function addRoof(shapes: ShapeBuilder, isLit: boolean): void {
  const { startShape, addBox } = shapes;
  startShape();
  addArch(shapes, [0.25, 4.5], ROOF_REACH, ROOF_HEIGHT, ROOF);

  for (const x of RIBS) {
    startShape();
    addArch(shapes, [x, x + RIB_WIDTH], ROOF_REACH + 0.05, ROOF_HEIGHT + 1.5, shadeColour(ROOF, 0.22));
  }

  // The wall under the roof at the front, with a round window in it
  startShape();
  addArch(shapes, [4.45, 4.52], ROOF_REACH - 0.1, ROOF_HEIGHT - 2, WALL);
  startShape();
  addArch(shapes, [4.5, 4.56], ROOF_REACH * FAN_SIZE + 0.06, ROOF_HEIGHT * FAN_SIZE + 1.5, WHITE);
  startShape();
  const glass = isLit ? '#ffe08a' : '#8fcbe8';
  addArch(shapes, [4.5, 4.58], ROOF_REACH * FAN_SIZE, ROOF_HEIGHT * FAN_SIZE, glass, isLit);
  startShape();

  for (const offset of FAN_BARS) {
    const top = WALL_TOP + ROOF_HEIGHT * FAN_SIZE * getArchWidth(offset / (ROOF_REACH * FAN_SIZE));
    addBox(4.5, MIDDLE + offset - 0.03, WALL_TOP, 4.6, MIDDLE + offset + 0.03, top - 1, WHITE);
  }
}

/** Adds the roof above the door, on two posts. */
function addCanopy({ startShape, addBox }: ShapeBuilder): void {
  for (const y of [MIDDLE - 0.95, MIDDLE + 0.87]) {
    startShape();
    addBox(4.84, y, 0, 4.92, y + 0.08, 52, COLOURS.navy);
  }

  startShape();
  addBox(WALLS.maxX, MIDDLE - 1.02, 52, 4.97, MIDDLE + 1.02, 55, COLOURS.mustard);
  startShape();
  addBox(WALLS.maxX, MIDDLE - 1.04, 55, 4.99, MIDDLE + 1.04, 57, COLOURS.navy, { bevel: 0.03 });
}

/** Adds a basket to the side, to shoot at from outside. */
function addHoop(shapes: ShapeBuilder): void {
  const { startShape, addBox, addCylinder } = shapes;
  const middle = 2.4;
  startShape();
  addPanel(
    shapes,
    WALLS,
    { face: 'left', start: middle - 0.48, end: middle + 0.48, bottom: 29, top: 48, depth: 0.04 },
    COLOURS.navy,
  );
  startShape();
  addPanel(
    shapes,
    WALLS,
    { face: 'left', start: middle - 0.42, end: middle + 0.42, bottom: 30, top: 47, depth: 0.05 },
    WHITE,
  );
  startShape();
  addPanel(
    shapes,
    WALLS,
    { face: 'left', start: middle - 0.2, end: middle + 0.2, bottom: 33, top: 41, depth: 0.06 },
    COLOURS.coral,
  );
  addPanel(
    shapes,
    WALLS,
    { face: 'left', start: middle - 0.13, end: middle + 0.13, bottom: 34.5, top: 39.5, depth: 0.07 },
    WHITE,
  );
  startShape();
  addCylinder(middle, WALLS.minY - 0.24, 0.17, 32, 33.5, BASKETBALL);
  startShape();
  addCylinder(middle, WALLS.minY - 0.24, 0.14, 26, 32, WHITE, { taper: 0.05 });
  startShape();
  addBox(middle - 0.03, WALLS.minY - 0.1, 32, middle + 0.03, WALLS.minY, 33.5, BASKETBALL);
}

export default {
  name: 'Gym hall',
  category: 'scenery',
  width: 5,
  depth: 5,
  height: 100,
  entrance: [5, 2],
  getVariant: getNightVariant,
  getLight: (_furniture, { isDark }) => (isDark ? createDoorLight([5.2, MIDDLE]) : null),
  build(shapes, variant) {
    const { startShape, addBox } = shapes;
    const isLit = variant === 1;
    addWalls(shapes, WALLS, 0, WALL_TOP, { wall: WALL, trim: COLOURS.navy });

    for (const [bottom, colour] of LINES) {
      startShape();
      addBox(0.34, 0.34, bottom, 4.52, 4.66, bottom + 4, colour);
    }

    addDoor(shapes, WALLS, MIDDLE, COLOURS.navy, isLit);

    for (const middle of [1.1, 2.4, 3.7]) {
      addWindow(shapes, WALLS, { face: 'right', middle, ...WINDOW }, isLit);
    }

    for (const middle of [1.0, 3.8]) {
      addWindow(shapes, WALLS, { face: 'left', middle, ...WINDOW, width: 0.8 }, isLit);
    }

    for (const middle of [0.95, 4.05]) {
      addWindow(shapes, WALLS, { face: 'front', middle, ...WINDOW, width: 0.8 }, isLit);
    }

    addHoop(shapes);
    addRoof(shapes, isLit);
    addCanopy(shapes);
    addSign(shapes, { ...WALLS, maxX: 4.6 }, MIDDLE, WALL_TOP + 1, 'basketball', COLOURS.cream);
  },
} satisfies SolidDefinition;
