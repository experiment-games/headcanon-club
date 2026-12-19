import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import { addHangingRope } from '../beamShape';
import type { ShapeBuilder, SolidDefinition } from '../definition';
import { addHullSides, createHullOutline, getInnerLevel, type HullLevel } from '../hullShape';
import { addParrot, PARROT_FRAME_COUNT, PARROT_FRAMES_PER_SECOND } from '../parrotShape';
import { addRing } from '../ringShape';

const PAINT = '#ee5a5a';
const WOOD = '#c98a4f';
const ROPE = '#e3cd9d';
const PARROT = { body: '#4fb55c', wings: '#3f7fe0', edge: '#ffc94d' };

const MIDDLE_Y = 1;

/** The outside of the boat from the water up: the height of each level, and its outline. */
const LEVELS: (HullLevel & { z: number })[] = [
  { z: 0, stern: 0.52, bow: 3.12, halfWidth: 0.4 },
  { z: 4, stern: 0.4, bow: 3.42, halfWidth: 0.58 },
  { z: 8, stern: 0.34, bow: 3.6, halfWidth: 0.66 },
  { z: 11, stern: 0.31, bow: 3.68, halfWidth: 0.68 },
];
const FLOOR = 3;
const TOP = 11;
const SIDE = 0.08;

/** Where the rope is tied to the jetty. */
const POST = { x: 3.3, y: 0.12 };

/** Where the parrot sits, on a short post at the bow. */
const PERCH = { x: 3.32, y: MIDDLE_Y, z: TOP + 6 };

/** Adds the boat itself. It is higher by the lift, in pixels, when a wave is under it. */
function addBoat(shapes: ShapeBuilder, lift: number): void {
  const { startShape, addBox, addPrism, addCylinder, turnParts } = shapes;
  const [keel, bilge, side, edge] = LEVELS;
  const floor = createHullOutline(keel, MIDDLE_Y);
  startShape();
  addPrism(floor, floor, 0, FLOOR + lift, shadeColour(WOOD, -0.2));

  // Boards that overlap, and a wider one along the top
  startShape();
  addHullSides(shapes, MIDDLE_Y, [keel, bilge], [0, bilge.z + lift], SIDE, shadeColour(PAINT, -0.1));
  startShape();
  addHullSides(shapes, MIDDLE_Y, [bilge, side], [bilge.z + lift, side.z + lift], SIDE, PAINT);
  startShape();
  addHullSides(shapes, MIDDLE_Y, [side, edge], [side.z + lift, edge.z + lift], SIDE + 0.04, COLOURS.cream);

  // Seats at the stern and the bow, and two benches
  const seat = getInnerLevel(side, SIDE / 2);

  for (const range of [{ maxX: 0.8 }, { minX: 2.85 }]) {
    const outline = createHullOutline(seat, MIDDLE_Y, range);
    startShape();
    addPrism(outline, outline, 7 + lift, 9 + lift, WOOD);
  }

  for (const x of [1, 2.1]) {
    startShape();
    addBox(x, MIDDLE_Y - 0.6, 7 + lift, x + 0.3, MIDDLE_Y + 0.6, 9 + lift, WOOD, { bevel: 0.02 });
  }

  // An oar on each side, in a ring that holds it
  for (const direction of [-1, 1]) {
    const y = MIDDLE_Y + direction * 0.61;
    const top = TOP + lift;
    startShape();
    addBox(1.5, y - 0.06, top, 1.66, y + 0.06, top + 2.5, COLOURS.mustard);
    turnParts({ x: 1.58, y, z: top }, { twist: direction * 4 }, () => {
      startShape();
      addBox(0.85, y - 0.03, top + 0.5, 2.55, y + 0.03, top + 2, shadeColour(WOOD, 0.3));
      startShape();
      addBox(0.4, y - 0.09, top + 0.5, 0.9, y + 0.09, top + 2, COLOURS.teal, { chamfer: 0.04 });
    });
  }

  startShape();
  addCylinder(PERCH.x, PERCH.y, 0.09, 9 + lift, PERCH.z - 2 + lift, COLOURS.darkWood);
  startShape();
  addCylinder(PERCH.x, PERCH.y, 0.12, PERCH.z - 2 + lift, PERCH.z + lift, COLOURS.mustard, { bevel: 0.03 });
}

export default {
  name: 'Rowing boat',
  category: 'scenery',
  width: 4,
  depth: 2,
  isOnWater: true,
  entrance: [1, -1],
  boardingTile: [1, 0],
  standingHeight: FLOOR,
  stateCount: 2,
  parrot: { name: 'Captain Kiwi', colour: PARROT.body, place: [PERCH.x, PERCH.y], height: TOP + 32 },
  frameCount: PARROT_FRAME_COUNT,
  framesPerSecond: PARROT_FRAMES_PER_SECOND,
  build(shapes, state, frame) {
    const { startShape, addCylinder, shakeOffSnow } = shapes;

    // It bobs on the water, slower than the parrot moves.
    const lift = frame < PARROT_FRAME_COUNT / 2 ? 0 : 1;
    addBoat(shapes, lift);

    // Post with the rope that keeps the boat here
    startShape();
    addCylinder(POST.x, POST.y, 0.1, 0, 17, COLOURS.darkWood, { bevel: 0.03 });
    startShape();
    addRing(shapes, { ...POST, z: 10 }, { radius: 0.13, thickness: 0.04, height: 4, segments: 10 }, ROPE);
    startShape();
    addHangingRope(
      shapes,
      [
        { x: POST.x, y: POST.y + 0.1, z: 12 },
        { x: PERCH.x - 0.1, y: PERCH.y - 0.1, z: TOP + 2 + lift },
      ],
      3,
      0.06,
      ROPE,
    );

    // The captain
    shakeOffSnow(() => addParrot(shapes, { ...PERCH, z: PERCH.z + lift }, PARROT, frame, state === 1));
  },
} satisfies SolidDefinition;
