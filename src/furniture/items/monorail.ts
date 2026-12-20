import { mixColours, shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { ShapeBuilder, SolidDefinition } from '../definition';
import {
  addPillar,
  addRail,
  addSlantedSlab,
  getLitVariant,
  getStrip,
  MONORAIL_COLOURS,
  PILLAR_DISTANCE,
  type ProfilePoint,
} from '../monorailShape';
import { addTrain, TRAIN, TRAIN_FLOOR } from '../monorailTrainShape';

// The station of the monorail, with the train at its platform. The rail runs along y at the back, and people walk up
// the steps at the front, straight into the doorway of the train.

const LENGTH = 8;
const { concrete, shell, slate, dark } = MONORAIL_COLOURS;

/** The platform, which is as high as the floor of the train. */
const DECK = { back: 1.84, front: 3, bottom: TRAIN_FLOOR - 4, top: TRAIN_FLOOR, start: 0.06, end: LENGTH - 0.06 };

/** The steps go up from the front of the platform to the doorway. */
const STEPS = { start: TRAIN.doorStart, end: TRAIN.doorEnd, top: 2, count: 4 };
const MIDDLE = (STEPS.start + STEPS.end) / 2;

/** The parts of the platform on both sides of the steps. */
const WINGS: [start: number, end: number][] = [
  [DECK.start, STEPS.start],
  [STEPS.end, DECK.end],
];

const RAILING_TOP = DECK.top + 11;
const PAVING = '#e2e6f1';
const ROOF_GLASS = '#bdeaf4';

/** The roof, seen along the rail: it rises from the masts behind the train, and bends forward over the platform. */
const ROOF = { x: 0.1, bottom: 70, reach: 2.7, rise: 26, partCount: 4 };
const MASTS = [0.5, 2.25, 4, 5.75, 7.5];

/** The gate above the steps, with the board on it. */
const GATE = { x: 2.9, top: 84, boardBottom: 79 };

/** A train on its rail, for those who don't read yet. Each letter is a pixel. */
const PICTURE = [
  '..wwwww..',
  '.wwwwwww.',
  '.wgggggw.',
  '.wgggggw.',
  '.wwwwwww.',
  '.wywwwyw.',
  '.wwwwwww.',
  '...www...',
  'ttttttttt',
];
const PICTURE_COLOURS: Record<string, string> = { w: '#ffffff', g: '#6fd8ee', y: COLOURS.mustard, t: '#6fd8ee' };

function addDeck(shapes: ShapeBuilder, isLit: boolean): void {
  const { startShape, addBox } = shapes;
  const strip = getStrip(isLit);

  for (const [start, end] of WINGS) {
    // The platform seems to float, because what it stands on is darker and further back.
    startShape();
    addBox(DECK.back + 0.06, start + 0.1, 0, DECK.front - 0.14, end - 0.1, DECK.bottom, slate);

    for (let y = Math.ceil(start + 0.3); y < end - 0.3; y++) {
      addBox(DECK.front - 0.15, y - 0.02, 1, DECK.front - 0.13, y + 0.02, DECK.bottom, dark);
    }

    startShape();
    addBox(DECK.back, start, DECK.bottom, DECK.front, end, DECK.top, PAVING, { bevel: 0.02 });

    for (let y = Math.ceil(start + 0.3); y < end - 0.3; y++) {
      addBox(
        DECK.back + 0.14,
        y - 0.015,
        DECK.top,
        DECK.front - 0.06,
        y + 0.015,
        DECK.top + 0.2,
        shadeColour(PAVING, -0.12),
      );
    }

    startShape();
    addBox(
      DECK.front,
      start + 0.04,
      DECK.bottom + 1,
      DECK.front + 0.02,
      end - 0.04,
      DECK.bottom + 3,
      strip.colour,
      strip.shape,
    );
  }

  // The part between the steps and the doorway
  startShape();
  addBox(DECK.back, STEPS.start, 0, STEPS.top, STEPS.end, DECK.top, PAVING);

  // The line that shows how close to the edge is safe
  startShape();
  addBox(DECK.back + 0.02, DECK.start, DECK.top, DECK.back + 0.13, DECK.end, DECK.top + 0.3, COLOURS.mustard);
}

function addSteps({ startShape, addBox }: ShapeBuilder, isLit: boolean): void {
  const strip = getStrip(isLit);
  const stepHeight = DECK.top / STEPS.count;
  const stepDepth = (DECK.front - STEPS.top) / STEPS.count;

  for (let i = 0; i < STEPS.count; i++) {
    const nose = DECK.front - i * stepDepth;
    const top = (i + 1) * stepHeight;
    startShape();
    addBox(
      STEPS.top,
      STEPS.start,
      top - stepHeight,
      nose,
      STEPS.end,
      top,
      shadeColour(PAVING, -0.03 * (STEPS.count - i)),
    );
    startShape();
    addBox(nose - 0.02, STEPS.start + 0.06, top - 1.2, nose + 0.01, STEPS.end - 0.06, top, strip.colour, strip.shape);
  }
}

/** Adds the ground in front of the steps, with lines of light towards them and a low lamp on each side. */
function addForecourt({ startShape, addBox, addCylinder }: ShapeBuilder, isLit: boolean): void {
  const strip = getStrip(isLit);
  startShape();
  addBox(DECK.front, STEPS.start - 0.3, 0, 3.97, STEPS.end + 0.3, 1, concrete, { chamfer: 0.12 });

  for (const y of [STEPS.start + 0.02, STEPS.end - 0.08]) {
    startShape();
    addBox(DECK.front + 0.04, y, 1, 3.9, y + 0.06, 1.3, strip.colour, strip.shape);
  }

  for (const y of [STEPS.start - 0.16, STEPS.end + 0.16]) {
    startShape();
    addCylinder(3.8, y, 0.075, 1, 9, slate);
    startShape();
    addCylinder(3.8, y, 0.085, 9, 12, isLit ? MONORAIL_COLOURS.litStrip : '#f5fbff', { isGlowing: isLit, bevel: 0.03 });
  }
}

/** Adds a long box with clipped bushes in it, in front of the platform. */
function addPlanter({ startShape, addBox, addBall }: ShapeBuilder, start: number, end: number): void {
  startShape();
  addBox(3.2, start, 0, 3.74, end, 6, slate, { chamfer: 0.06 });
  startShape();
  addBox(3.17, start - 0.03, 6, 3.77, end + 0.03, 7.5, shell, { chamfer: 0.07 });
  const count = Math.round((end - start) / 0.5);

  for (let i = 0; i < count; i++) {
    const y = start + ((i + 0.5) * (end - start)) / count;
    const colour = mixColours(COLOURS.leaf, COLOURS.lightLeaf, (i % 3) / 2.5);
    startShape();
    addBall({ x: 3.47, y, z: 11.5 + (i % 2) }, { x: 0.27, y: 0.3, z: 6 + (i % 2) }, colour);
  }
}

/** Adds the glass along the edges of the platform, with a rail on posts. */
function addRailings({ startShape, addBox, addGlass }: ShapeBuilder): void {
  const glass = '#c8eef6';
  const x = DECK.front - 0.07;

  for (const [start, end] of WINGS) {
    const postCount = Math.round((end - start) / 0.9);
    addGlass(x, start + 0.05, DECK.top, x + 0.03, end - 0.05, RAILING_TOP - 1, glass, 0.32);
    startShape();

    for (let i = 0; i <= postCount; i++) {
      const y = start + 0.05 + (i * (end - start - 0.16)) / postCount;
      addBox(x - 0.01, y, DECK.top, x + 0.04, y + 0.06, RAILING_TOP - 1, COLOURS.metal);
    }

    addBox(x - 0.03, start + 0.03, RAILING_TOP - 1, x + 0.06, end - 0.03, RAILING_TOP + 0.5, shell);
  }

  // The short sides
  for (const y of [DECK.start + 0.03, DECK.end - 0.08]) {
    addGlass(DECK.back + 0.3, y, DECK.top, x, y + 0.03, RAILING_TOP - 1, glass, 0.32);
    startShape();
    addBox(DECK.back + 0.26, y - 0.01, DECK.top, DECK.back + 0.32, y + 0.04, RAILING_TOP - 1, COLOURS.metal);
    addBox(DECK.back + 0.24, y - 0.02, RAILING_TOP - 1, x + 0.06, y + 0.05, RAILING_TOP + 0.5, shell);
  }
}

/** Adds a bench without legs in sight, and a post with a screen on it. */
function addSeating({ startShape, addBox }: ShapeBuilder, isLit: boolean): void {
  for (const start of [0.55, 5.35]) {
    startShape();
    addBox(2.3, start + 0.12, DECK.top, 2.56, start + 1.28, DECK.top + 4, dark);
    startShape();
    addBox(2.2, start, DECK.top + 4, 2.66, start + 1.4, DECK.top + 6, shell, { chamfer: 0.08, bevel: 0.03 });
    startShape();
    addBox(2.24, start + 0.08, DECK.top + 6, 2.62, start + 1.32, DECK.top + 7, COLOURS.coral, { chamfer: 0.06 });
  }

  startShape();
  addBox(2.34, 7.3, DECK.top, 2.52, 7.52, DECK.top + 24, slate, { chamfer: 0.03, bevel: 0.03 });
  startShape();
  addBox(2.52, 7.33, DECK.top + 12, 2.54, 7.49, DECK.top + 21, isLit ? MONORAIL_COLOURS.litStrip : '#9fe4ee', {
    isGlowing: isLit,
  });
}

/** Adds the gate above the steps: two posts and a beam, with a picture of the train on a board. */
function addGate(shapes: ShapeBuilder, isLit: boolean): void {
  const { startShape, addBox, addMark } = shapes;
  const strip = getStrip(isLit);
  const { x, top, boardBottom } = GATE;

  for (const y of [STEPS.start - 0.09, STEPS.end + 0.01]) {
    startShape();
    addBox(x, y, DECK.top, x + 0.08, y + 0.08, top - 3, shell);
    startShape();
    addBox(x + 0.08, y + 0.02, DECK.top + 4, x + 0.095, y + 0.06, top - 6, strip.colour, strip.shape);
  }

  startShape();
  addBox(x - 0.03, STEPS.start - 0.14, top - 3, x + 0.11, STEPS.end + 0.14, top, shell, { chamfer: 0.03, bevel: 0.03 });
  startShape();
  addBox(x, STEPS.start + 0.02, top - 4.2, x + 0.08, STEPS.end - 0.02, top - 3, strip.colour, strip.shape);

  const boardTop = boardBottom + PICTURE.length + 4;
  const halfWidth = (PICTURE[0].length + 4) / 32;
  startShape();
  addBox(
    x + 0.11,
    MIDDLE - halfWidth - 0.04,
    boardBottom - 1,
    x + 0.15,
    MIDDLE + halfWidth + 0.04,
    boardTop + 1,
    shell,
  );
  startShape();
  addBox(x + 0.15, MIDDLE - halfWidth, boardBottom, x + 0.17, MIDDLE + halfWidth, boardTop, COLOURS.navy);

  PICTURE.forEach((row, i) => {
    [...row].forEach((letter, j) => {
      if (letter !== '.') {
        const point = { x: x + 0.17, y: MIDDLE + (Math.floor(row.length / 2) - j) / 16, z: boardTop - 2 - i };
        addMark(point, 1, 1, PICTURE_COLOURS[letter]);
      }
    });
  });
}

/** A point on the bend of the roof, from 0 at the top of a mast to 1 at its front edge. */
function getRoofPoint(part: number): ProfilePoint {
  const angle = (part * Math.PI) / 2;

  return { x: ROOF.x + ROOF.reach * (1 - Math.cos(angle)), z: ROOF.bottom + ROOF.rise * Math.sin(angle) };
}

/** Adds the roof: masts behind the train that bend forward, and sheets of glass that lie on them. */
function addRoof(shapes: ShapeBuilder, isLit: boolean): void {
  const { startShape, addBox, addGlass } = shapes;
  const strip = getStrip(isLit);
  const points = Array.from({ length: ROOF.partCount + 1 }, (_value, i) => getRoofPoint(i / ROOF.partCount));
  const lip = points.at(-1)!;

  for (const y of MASTS) {
    startShape();
    addBox(ROOF.x - 0.1, y - 0.1, 0, ROOF.x + 0.1, y + 0.1, 3, slate, { chamfer: 0.04 });
    startShape();
    addBox(ROOF.x - 0.06, y - 0.06, 3, ROOF.x + 0.06, y + 0.06, ROOF.bottom, shell);

    for (let i = 1; i < points.length; i++) {
      addSlantedSlab(shapes, [points[i - 1], points[i]], [y - 0.06, y + 0.06], 3, shell);
    }

    startShape();
    addBox(lip.x - 0.03, y - 0.08, lip.z - 3.5, lip.x + 0.05, y + 0.08, lip.z + 0.5, strip.colour, strip.shape);
  }

  // Glass turns a part into something else, so each sheet lies flat, a bit higher than the one behind it.
  for (let i = 2; i < points.length; i++) {
    const z = (points[i - 1].z + points[i].z) / 2 + 1;
    addGlass(points[i - 1].x - 0.04, 0.1, z, points[i].x + 0.04, LENGTH - 0.1, z + 1, ROOF_GLASS, 0.3);
  }
}

export default {
  name: 'Monorail',
  category: 'scenery',
  width: 4,
  depth: LENGTH,
  height: 112,
  entrance: [4, 3],
  boardingTile: [1, 3],
  standingHeight: TRAIN_FLOOR,
  getVariant: getLitVariant,
  getLight: (_furniture, { isDark }) =>
    isDark ? { z: 30, position: [2, MIDDLE], radius: 132, colour: '#cdf2ff', intensity: 0.8 } : null,
  build(shapes, variant) {
    const isLit = variant === 1;

    for (let y = PILLAR_DISTANCE / 2; y < LENGTH; y += PILLAR_DISTANCE) {
      addPillar(shapes, y);
    }

    addRail(shapes, [0, LENGTH], isLit);
    addRoof(shapes, isLit);
    addTrain(shapes, isLit);
    addDeck(shapes, isLit);
    addSteps(shapes, isLit);
    addForecourt(shapes, isLit);
    addPlanter(shapes, 0.3, STEPS.start - 0.5);
    addPlanter(shapes, STEPS.end + 0.5, LENGTH - 0.3);
    addRailings(shapes);
    addSeating(shapes, isLit);
    addGate(shapes, isLit);
  },
} satisfies SolidDefinition;
