import { shadeColour } from '../../drawing/colour';
import { CRAB_COLOURS } from '../crabPicture';
import type { ShapeBuilder, SolidDefinition } from '../definition';

const ROCK = '#8f8ba6';
const SEAWEED = '#4f9a6a';
const FOAM = '#dff8fb';

const ROCKS = [
  { x: 0.75, y: 0.75, size: 0.5, height: 20 },
  { x: 1.4, y: 1.05, size: 0.36, height: 11 },
  { x: 0.8, y: 1.5, size: 0.28, height: 6 },
];

/** Adds a rock of two blocks. The upper one is smaller and a bit further to the back. */
function addRock({ startShape, addBox }: ShapeBuilder, { x, y, size, height }: (typeof ROCKS)[number], colour: string) {
  startShape();
  addBox(x - size, y - size, 0, x + size, y + size, height * 0.55, shadeColour(colour, -0.05), {
    chamfer: size * 0.55,
    taper: size * 0.18,
  });
  startShape();
  addBox(x - size * 0.78, y - size * 0.8, height * 0.5, x + size * 0.6, y + size * 0.62, height, colour, {
    chamfer: size * 0.4,
    taper: size * 0.25,
    bevel: 0.05,
  });
}

export default {
  name: 'Sea rocks',
  category: 'scenery',
  width: 2,
  depth: 2,
  isOnWater: true,
  build(shapes) {
    const { startShape, addBox, addMark } = shapes;

    for (const { x, y, size } of ROCKS) {
      const foam = size + 0.08;
      startShape();
      addBox(x - foam, y - foam, 0, x + foam, y + foam, 0.6, FOAM, { chamfer: foam * 0.6 });
    }

    ROCKS.forEach((rock, i) => addRock(shapes, rock, shadeColour(ROCK, i * 0.07 - 0.03)));

    // Seaweed that the sea left behind, and a small crab that sits in the sun
    const [large, middle] = ROCKS;
    startShape();
    addBox(
      large.x - 0.3,
      large.y + 0.1,
      large.height * 0.55,
      large.x + 0.1,
      large.y + 0.4,
      large.height * 0.55 + 1,
      SEAWEED,
      {
        chamfer: 0.1,
      },
    );
    startShape();
    addBox(
      middle.x - 0.2,
      middle.y - 0.2,
      middle.height,
      middle.x + 0.12,
      middle.y + 0.12,
      middle.height + 0.5,
      shadeColour(ROCK, 0.12),
      {
        chamfer: 0.1,
      },
    );
    const crab = { x: middle.x - 0.04, y: middle.y - 0.04, z: middle.height + 0.5 };
    addMark(crab, 3, 2, CRAB_COLOURS.c);
    addMark(crab, 1, 1, CRAB_COLOURS.c, [-3, -2]);
    addMark(crab, 1, 1, CRAB_COLOURS.c, [3, -2]);
    addMark(crab, 1, 1, CRAB_COLOURS.c, [-2, 1]);
    addMark(crab, 1, 1, CRAB_COLOURS.c, [2, 1]);
    addMark(crab, 1, 1, CRAB_COLOURS.k, [-1, -1]);
    addMark(crab, 1, 1, CRAB_COLOURS.k, [1, -1]);
  },
} satisfies SolidDefinition;
