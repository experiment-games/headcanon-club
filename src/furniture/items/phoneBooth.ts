import { mixColours, shadeColour } from '../../drawing/colour';
import type { ShapeBuilder, SolidDefinition, SurroundingPart } from '../definition';
import { addPairDots, getPairLight, PAIR_COLOURS } from '../teleporterShape';

const BLUE = '#2c62c9';
const PANEL_BLUE = shadeColour(BLUE, -0.2);
const WINDOW = '#fff3c4';
const SIGN = '#1c2750';

const WALL_START = 0.1;
const WALL_END = 0.9;
const WALL_THICKNESS = 0.08;
const WALL_BOTTOM = 3;
const WALL_TOP = 46;

/** How bright the lamp on the roof is, per frame. */
const LAMP_LIGHT = [0, 0.2, 0.45, 0.2];

type AddSlab = (start: number, end: number, bottom: number, top: number, reach: number, colour: string) => void;

/** The closed sides. A slab runs along the side, and reaches from the inside of the wall to a distance outside it. */
function listSides({ addBox }: ShapeBuilder): [part: SurroundingPart, addSlab: AddSlab][] {
  const near = WALL_START;
  const far = WALL_END;

  return [
    [
      'back',
      (start, end, bottom, top, reach, colour) =>
        addBox(near - reach, start, bottom, near + WALL_THICKNESS, end, top, colour),
    ],
    [
      'left',
      (start, end, bottom, top, reach, colour) =>
        addBox(start, near - reach, bottom, end, near + WALL_THICKNESS, top, colour),
    ],
    [
      'right',
      (start, end, bottom, top, reach, colour) =>
        addBox(start, far - WALL_THICKNESS, bottom, end, far + reach, top, colour),
    ],
  ];
}

/** Adds three walls, each with two columns of panels and a window on top. */
function addWalls(shapes: ShapeBuilder): void {
  const { startShape } = shapes;

  for (const [part, addSlab] of listSides(shapes)) {
    startShape(part);
    addSlab(WALL_START, WALL_END, WALL_BOTTOM, WALL_TOP, 0, BLUE);

    for (const start of [0.19, 0.54]) {
      const end = start + 0.27;

      for (const bottom of [6, 19]) {
        startShape(part);
        addSlab(start, end, bottom, bottom + 10, 0.005, PANEL_BLUE);
      }

      startShape(part);
      addSlab(start, end, 32, 42, 0.005, WINDOW);
    }
  }
}

/** Adds the light that someone walks into. */
function addInside({ startShape, addBox }: ShapeBuilder, colour: string): void {
  const inside = WALL_START + WALL_THICKNESS;
  const lining = 0.01;
  startShape('back');
  addBox(inside, inside, WALL_BOTTOM, inside + lining, 1 - inside, WALL_TOP, colour, { isGlowing: true });
  startShape('left');
  addBox(inside, inside, WALL_BOTTOM, 1 - inside, inside + lining, WALL_TOP, shadeColour(colour, -0.15));
  startShape('right');
  addBox(inside, 1 - inside - lining, WALL_BOTTOM, 1 - inside, 1 - inside, WALL_TOP, shadeColour(colour, -0.15));
}

export default {
  name: 'Phone booth',
  category: 'fun',
  searchWords: 'blue teleporter portal travel door box telephone cabin',
  unlockPrice: 25,
  width: 1,
  depth: 1,
  standingHeight: WALL_BOTTOM,
  isTeleporter: true,
  stateCount: PAIR_COLOURS.length,
  frameCount: LAMP_LIGHT.length,
  framesPerSecond: 3,
  getLight: getPairLight,
  build(shapes, state, frame) {
    const { startShape, addBox, addCylinder } = shapes;
    const colour = PAIR_COLOURS[state];

    startShape();
    addBox(0.04, 0.04, 0, 0.96, 0.96, WALL_BOTTOM, shadeColour(BLUE, -0.3), { bevel: 0.03 });
    startShape();
    addBox(0.18, 0.18, WALL_BOTTOM, 0.9, 0.82, WALL_BOTTOM + 0.5, mixColours(colour, WINDOW, 0.4), { isGlowing: true });
    addWalls(shapes);
    addInside(shapes, mixColours(colour, WINDOW, 0.25));

    // Posts beside the open front
    for (const y of [WALL_START, WALL_END - WALL_THICKNESS]) {
      startShape('front');
      addBox(WALL_END - WALL_THICKNESS, y, WALL_BOTTOM, WALL_END, y + WALL_THICKNESS, WALL_TOP, BLUE);
    }

    // Sign, with dots instead of words
    startShape('top');
    addBox(0.07, 0.07, WALL_TOP - 1, 0.93, 0.93, 52, BLUE);
    startShape('top');
    addBox(0.06, 0.16, WALL_TOP, 0.94, 0.84, 51, SIGN, { isGlowing: true });
    addBox(0.16, 0.06, WALL_TOP, 0.84, 0.94, 51, SIGN, { isGlowing: true });
    addPairDots(shapes, state, 0.06, 49.5, '#fffdf6');

    // Roof in steps, with a lamp
    startShape('top');
    addBox(0.1, 0.1, 52, 0.9, 0.9, 54, BLUE, { bevel: 0.03 });
    startShape('top');
    addBox(0.2, 0.2, 54, 0.8, 0.8, 56, BLUE, { taper: 0.06 });
    startShape('top');
    addCylinder(0.5, 0.5, 0.13, 56, 60, mixColours(colour, '#ffffff', LAMP_LIGHT[frame]), { isGlowing: true });
    startShape('top');
    addCylinder(0.5, 0.5, 0.07, 60, 61, shadeColour(BLUE, -0.2));
  },
} satisfies SolidDefinition;
