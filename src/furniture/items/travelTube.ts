import { mixColours, shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { ShapeBuilder, SolidDefinition } from '../definition';
import { addPairDots, getPairLight, PAIR_COLOURS } from '../teleporterShape';

const GLASS = '#d4fff6';
const CASING = '#dfe4f0';
const GLASS_BOTTOM = 5;
const GLASS_TOP = 52;
const DOOR_TOP = 47;

const FRAME_COUNT = 4;

/** How far apart gusts are that follow each other, in pixels. They rise this far in all frames together. */
const GUST_DISTANCE = 16;
const GUST_LENGTH = 5;

/** Where gusts of air rise, and how far they are ahead of the others. */
const GUSTS = [
  { x: 0.28, y: 0.42, start: 0 },
  { x: 0.42, y: 0.24, start: 9 },
  { x: 0.74, y: 0.56, start: 5 },
  { x: 0.54, y: 0.76, start: 12 },
];

/** Adds the air that rises behind and in front of whoever is in the tube. */
function addGusts({ startShape, addBox }: ShapeBuilder, frame: number): void {
  for (const { x, y, start } of GUSTS) {
    const offset = (start + (frame * GUST_DISTANCE) / FRAME_COUNT) % GUST_DISTANCE;

    for (let bottom = GLASS_BOTTOM + offset; bottom + GUST_LENGTH < GLASS_TOP; bottom += GUST_DISTANCE) {
      startShape(x + y > 1 ? 'top' : undefined);
      addBox(x - 0.02, y - 0.02, bottom, x + 0.02, y + 0.02, bottom + GUST_LENGTH, '#f4fffc', { isGlowing: true });
    }
  }
}

export default {
  name: 'Travel tube',
  category: 'fun',
  searchWords: 'teleporter portal glass pipe door future air',
  unlockPrice: 30,
  width: 1,
  depth: 1,
  standingHeight: GLASS_BOTTOM,
  isTeleporter: true,
  stateCount: PAIR_COLOURS.length,
  frameCount: FRAME_COUNT,
  framesPerSecond: 8,
  getLight: getPairLight,
  build(shapes, state, frame) {
    const { startShape, addBox, addCylinder, addGlass } = shapes;
    const colour = PAIR_COLOURS[state];

    // Base
    startShape();
    addCylinder(0.5, 0.5, 0.48, 0, 3, CASING, { bevel: 0.03 });
    startShape();
    addCylinder(0.5, 0.5, 0.43, 3, GLASS_BOTTOM, colour, { isGlowing: true });
    addCylinder(0.5, 0.5, 0.34, GLASS_BOTTOM, GLASS_BOTTOM + 0.2, mixColours(colour, COLOURS.dark, 0.6));

    // Tube
    addGusts(shapes, frame);
    startShape('top');
    addGlass(0.1, 0.1, GLASS_BOTTOM, 0.9, 0.9, GLASS_TOP, GLASS, 0.2, { chamfer: 0.23 });

    // Frame of the doorway
    startShape('front');

    for (const y of [0.28, 0.66]) {
      addBox(0.87, y, GLASS_BOTTOM, 0.92, y + 0.06, DOOR_TOP, CASING);
    }

    addBox(0.87, 0.28, DOOR_TOP - 2, 0.92, 0.72, DOOR_TOP, CASING);

    // Collar where the tube ends, with a dark opening
    startShape('top');
    addBox(0.06, 0.06, GLASS_TOP, 0.94, 0.94, 59, colour, { chamfer: 0.25, isGlowing: true });
    addPairDots(shapes, state, 0.06, 57, COLOURS.dark);
    startShape('top');
    addBox(0.03, 0.03, 59, 0.97, 0.97, 61, CASING, { chamfer: 0.26, bevel: 0.03 });
    startShape('top');
    addCylinder(0.5, 0.5, 0.33, 61, 61.2, shadeColour(COLOURS.dark, -0.1));
  },
} satisfies SolidDefinition;
