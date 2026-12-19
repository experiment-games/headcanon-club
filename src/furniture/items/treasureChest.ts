import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { ShapeBuilder, SolidDefinition } from '../definition';

const WOOD = '#a5683a';
const LID_WOOD = shadeColour(WOOD, 0.1);
const INSIDE = shadeColour(WOOD, -0.45);

const BACK = 0.2;
const FRONT = 0.78;
const LEFT = 0.1;
const RIGHT = 0.9;
const THICKNESS = 0.05;

/** How high the floor inside is, and the edge on which the lid lies. */
const FLOOR = 6;
const EDGE = 12;

/** The lid in layers from its edge up. Each is less deep than the one below it, which makes it round. */
const LID_LAYERS = [
  { bottom: EDGE, top: EDGE + 4, inset: 0 },
  { bottom: EDGE + 4, top: EDGE + 6, inset: 0.04 },
  { bottom: EDGE + 6, top: EDGE + 8, inset: 0.12 },
];

/** How far the lid is open, in degrees, per state. */
const LID_ANGLES = [0, 72];

/** Metal bands, from their start to their end along the chest. */
const BANDS = [
  [0.18, 0.28],
  [0.72, 0.82],
];
const BAND_DEPTH = 0.02;

/** How thick the dark wood inside the lid is, in tiles. */
const LINING = 0.012;

/** Shells and pebbles: what someone finds on a beach is the best treasure. */
const FINDS = [
  { x: 0.36, y: 0.26, colour: '#f7a8c4' },
  { x: 0.6, y: 0.3, colour: '#fff3d9' },
  { x: 0.42, y: 0.5, colour: '#4fd1b8' },
  { x: 0.62, y: 0.56, colour: '#f2876b' },
  { x: 0.38, y: 0.74, colour: '#8fd3e8' },
  { x: 0.6, y: 0.76, colour: '#ffd98a' },
];

/** Adds the box of the chest, which is hollow and holds the finds. */
function addChest({ startShape, addBox, addBall }: ShapeBuilder): void {
  startShape();
  addBox(BACK, LEFT, 0, FRONT, RIGHT, FLOOR, WOOD);
  addBox(BACK, LEFT, FLOOR, BACK + THICKNESS, RIGHT, EDGE, WOOD);
  addBox(FRONT - THICKNESS, LEFT, FLOOR, FRONT, RIGHT, EDGE, WOOD);
  addBox(BACK, LEFT, FLOOR, FRONT, LEFT + THICKNESS, EDGE, WOOD);
  addBox(BACK, RIGHT - THICKNESS, FLOOR, FRONT, RIGHT, EDGE, WOOD);
  startShape();
  addBox(BACK + THICKNESS, LEFT + THICKNESS, FLOOR, FRONT - THICKNESS, RIGHT - THICKNESS, FLOOR + 0.3, INSIDE);

  for (const { x, y, colour } of FINDS) {
    startShape();
    addBall({ x, y, z: FLOOR + 2 }, { x: 0.11, y: 0.11, z: 3.6 }, colour, { minZ: FLOOR });
  }

  for (const [start, end] of BANDS) {
    startShape();
    addBox(FRONT, start, 0, FRONT + BAND_DEPTH, end, EDGE, COLOURS.metal);
    startShape();
    addBox(BACK - BAND_DEPTH, start, 0, BACK, end, EDGE, COLOURS.metal);
  }
}

/** Adds dark wood to everything inside the lid that can be seen when it is open. */
function addLidLining({ startShape, addBox }: ShapeBuilder): void {
  const left = LEFT + THICKNESS;
  const right = RIGHT - THICKNESS;
  startShape();

  LID_LAYERS.forEach(({ bottom, top, inset }, i) => {
    const above = LID_LAYERS[i + 1];
    const back = BACK + (above ? Math.max(inset + THICKNESS, above.inset) : inset);
    const front = FRONT - (back - BACK);

    if (above) {
      addBox(back, left, bottom, back + LINING, right, top, INSIDE);
      addBox(front - LINING, left, bottom, front, right, top, INSIDE);
      addBox(back, left, bottom, front, left + LINING, top, INSIDE);
      addBox(back, right - LINING, bottom, front, right, top, INSIDE);
    }

    // The underside of a layer, as far as the one below it leaves it open
    if (i > 0) {
      addBox(BACK + inset, left, bottom - 0.4, FRONT - inset, right, bottom + (above ? 0 : 0.1), INSIDE);
    }
  });
}

/** Adds the lid as it lies on the chest. It is hollow too: only its sides and its top are there. */
function addLid({ startShape, addBox }: ShapeBuilder): void {
  startShape();

  LID_LAYERS.forEach(({ bottom, top, inset }, i) => {
    const above = LID_LAYERS[i + 1];
    const back = BACK + inset;
    const front = FRONT - inset;

    if (!above) {
      addBox(back, LEFT, bottom, front, RIGHT, top, LID_WOOD);

      return;
    }

    // Every side reaches to where the next layer starts, so that there are no gaps between them.
    const reach = Math.max(THICKNESS, above.inset - inset);
    addBox(back, LEFT, bottom, back + reach, RIGHT, top, LID_WOOD);
    addBox(front - reach, LEFT, bottom, front, RIGHT, top, LID_WOOD);
    addBox(back, LEFT, bottom, front, LEFT + THICKNESS, top, LID_WOOD);
    addBox(back, RIGHT - THICKNESS, bottom, front, RIGHT, top, LID_WOOD);
  });

  for (const [start, end] of BANDS) {
    startShape();

    for (const { bottom, top, inset } of LID_LAYERS) {
      addBox(FRONT - inset, start, bottom, FRONT - inset + BAND_DEPTH, end, top + 0.5, COLOURS.metal);
      addBox(BACK + inset - BAND_DEPTH, start, bottom, BACK + inset, end, top + 0.5, COLOURS.metal);
    }

    const { top, inset } = LID_LAYERS[LID_LAYERS.length - 1];
    addBox(BACK + inset, start, top, FRONT - inset, end, top + 0.5, COLOURS.metal);
  }
}

export default {
  name: 'Treasure chest',
  category: 'decoration',
  searchWords: 'pirate box beach shells',
  foundAt: 'treasure',
  width: 1,
  depth: 1,
  stateCount: LID_ANGLES.length,
  interaction: {
    use({ furniture }) {
      furniture.state = (furniture.state + 1) % LID_ANGLES.length;
    },
  },
  build(shapes, state) {
    const { startShape, addBox, addMark, turnParts } = shapes;
    addChest(shapes);
    turnParts({ x: BACK, y: 0.5, z: EDGE }, { forward: LID_ANGLES[state] }, () => {
      addLid(shapes);

      if (state) {
        addLidLining(shapes);
      }
    });

    startShape();
    addBox(FRONT, 0.43, 5, FRONT + 0.05, 0.57, EDGE, COLOURS.mustard);
    addMark({ x: FRONT + 0.05, y: 0.5, z: 8.5 }, 1, 2, COLOURS.dark);
  },
} satisfies SolidDefinition;
