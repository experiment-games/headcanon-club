import { shadeColour } from '../drawing/colour';
import { COLOURS } from '../drawing/palette';
import type { Vector } from '../types';
import type { ShapeBuilder, SurroundingPart } from './definition';
import { getStrip, MONORAIL_COLOURS, RAIL } from './monorailShape';

// The train of the monorail, which stands along y with its doors open towards +x. People stand in its doorway.

/** Where the train starts and ends, and where its doorway is. */
export const TRAIN = { start: 0.2, end: 6.8, doorStart: 2.75, doorEnd: 4.25 };

/** How high its floor is, in pixels. */
export const TRAIN_FLOOR = 16;

const DOOR_TOP = 64;
const HALF_WIDTH = 0.75;
const FRONT = RAIL.middle + HALF_WIDTH;
const BACK = RAIL.middle - HALF_WIDTH;
const WALL = 0.06;

/** How long the round part of each end is, in tiles. */
const NOSE_LENGTH = 1.15;
const NOSE_CORNERS = 8;

/** How far the lamps on a nose are from its middle, in tiles. */
const LAMP_OFFSET = 0.34;

const WINDOW = { bottom: 33, top: 54 };
const INSIDE = '#e4e9f6';
const LIT_INSIDE = '#fff3cf';
const SEAT = COLOURS.coral;

/** How wide the train is at a height, and how much shorter it is there at each end. */
interface Level {
  z: number;
  halfWidth: number;
  inset: number;
}

type Paint = 'skirt' | 'strip' | 'shell' | 'stripe' | 'glass' | 'roof';

/** The outside of the train from the bottom up: each part is between this level and the next. */
const LEVELS: (Level & { paint: Paint })[] = [
  { z: 10, halfWidth: 0.64, inset: 0.46, paint: 'skirt' },
  { z: 14.5, halfWidth: 0.73, inset: 0.24, paint: 'strip' },
  { z: TRAIN_FLOOR, halfWidth: 0.74, inset: 0.16, paint: 'shell' },
  { z: 22, halfWidth: HALF_WIDTH, inset: 0.03, paint: 'shell' },
  { z: 30, halfWidth: HALF_WIDTH, inset: 0, paint: 'stripe' },
  { z: WINDOW.bottom, halfWidth: HALF_WIDTH, inset: 0, paint: 'glass' },
  { z: WINDOW.top, halfWidth: HALF_WIDTH, inset: 0.44, paint: 'strip' },
  { z: WINDOW.top + 1.5, halfWidth: 0.745, inset: 0.49, paint: 'shell' },
  { z: DOOR_TOP, halfWidth: 0.7, inset: 0.74, paint: 'roof' },
  { z: 69, halfWidth: 0.5, inset: 1.08, paint: 'roof' },
  { z: 70.5, halfWidth: 0.36, inset: 1.32, paint: 'roof' },
];

/** The parts of the train along its length. People are in the middle one. */
type Section = 'start' | 'doorway' | 'end';

function createNoseOutline({ halfWidth, inset }: Level, direction: -1 | 1): Vector[] {
  const tip = direction < 0 ? TRAIN.start + inset : TRAIN.end - inset;
  const flat = direction < 0 ? TRAIN.doorStart : TRAIN.doorEnd;
  const centre = tip - direction * NOSE_LENGTH;

  const nose = Array.from({ length: NOSE_CORNERS + 1 }, (_value, i): Vector => {
    const angle = Math.PI * (1 + i / NOSE_CORNERS);

    return [RAIL.middle + Math.cos(angle) * halfWidth, centre - direction * Math.sin(angle) * NOSE_LENGTH];
  });

  return [...nose, [RAIL.middle + halfWidth, flat], [RAIL.middle - halfWidth, flat]];
}

function createOutline(level: Level, section: Section): Vector[] {
  if (section !== 'doorway') {
    return createNoseOutline(level, section === 'start' ? -1 : 1);
  }

  return [
    [RAIL.middle - level.halfWidth, TRAIN.doorStart],
    [RAIL.middle + level.halfWidth, TRAIN.doorStart],
    [RAIL.middle + level.halfWidth, TRAIN.doorEnd],
    [RAIL.middle - level.halfWidth, TRAIN.doorEnd],
  ];
}

/** What gives light in the dark. */
const LIGHTS: Paint[] = ['strip', 'glass'];

function getPaints(isLit: boolean): Record<Paint, string> {
  const { shell, dark, glass, litGlass } = MONORAIL_COLOURS;

  return {
    skirt: dark,
    strip: getStrip(isLit).colour,
    shell,
    stripe: COLOURS.coral,
    glass: isLit ? litGlass : glass,
    roof: shadeColour(shell, -0.07),
  };
}

/** Adds the outside of a section between two heights. Parts in the same paint that touch are one shape. */
function addShell(
  { startShape, addPrism }: ShapeBuilder,
  section: Section,
  [bottom, top]: [number, number],
  isLit: boolean,
  part?: SurroundingPart,
): void {
  const paints = getPaints(isLit);
  let lastPaint: Paint | null = null;

  LEVELS.slice(0, -1).forEach((level, i) => {
    const next = LEVELS[i + 1];

    if (level.z < bottom || next.z > top) {
      return;
    }

    if (level.paint !== lastPaint) {
      startShape(part);
      lastPaint = level.paint;
    }

    addPrism(createOutline(level, section), createOutline(next, section), level.z, next.z, paints[level.paint], {
      isGlowing: isLit && LIGHTS.includes(level.paint),
    });
  });
}

/** Adds what is on the outside of a section with a nose: bars between the windows, lamps, and a box on the roof. */
function addNoseDetails(shapes: ShapeBuilder, direction: -1 | 1, isLit: boolean): void {
  const { startShape, addBox } = shapes;
  const { shell, glass, litGlass } = MONORAIL_COLOURS;
  const tip = direction < 0 ? TRAIN.start : TRAIN.end;
  const door = direction < 0 ? TRAIN.doorStart : TRAIN.doorEnd;
  const along = (distance: number) => door + direction * distance;
  const span = (from: number, to: number): [number, number] => [
    Math.min(along(from), along(to)),
    Math.max(along(from), along(to)),
  ];

  // The bar where the windscreen starts, on both sides
  const [barStart, barEnd] = span(1.3, 1.42);

  for (const [minX, maxX] of [
    [FRONT, FRONT + 0.015],
    [BACK - 0.015, BACK],
  ]) {
    startShape();
    addBox(minX, barStart, WINDOW.bottom, maxX, barEnd, WINDOW.top, shell);
  }

  // A line of light from the sky in the glass
  if (!isLit) {
    const [lineStart, lineEnd] = span(0.82, 1.24);
    startShape();
    addBox(FRONT, lineStart, WINDOW.top - 4, FRONT + 0.012, lineEnd, WINDOW.top - 2, shadeColour(glass, 0.3));
  }

  // The door that has slid open, in front of the window next to it
  const [leafStart, leafEnd] = span(0.02, 0.74);
  startShape();
  addBox(FRONT, leafStart, TRAIN_FLOOR + 1, FRONT + 0.035, leafEnd, DOOR_TOP - 1, shell);
  addBox(FRONT, leafStart, TRAIN_FLOOR + 1, FRONT + 0.04, leafEnd, TRAIN_FLOOR + 4, COLOURS.teal);
  startShape();
  addBox(
    FRONT + 0.035,
    leafStart + 0.14,
    WINDOW.bottom + 1,
    FRONT + 0.045,
    leafEnd - 0.14,
    WINDOW.top,
    isLit ? litGlass : glass,
    {
      isGlowing: isLit,
    },
  );

  // Lamps low on the nose, which is round there
  for (const side of [-1, 1]) {
    const x = RAIL.middle + side * LAMP_OFFSET;
    const surface = tip - direction * (0.03 + NOSE_LENGTH * (1 - Math.sqrt(1 - (LAMP_OFFSET / HALF_WIDTH) ** 2)));
    const [lampStart, lampEnd] = [surface + direction * 0.03, surface - direction * 0.1].sort(
      (first, second) => first - second,
    );
    startShape();
    addBox(x - 0.08, lampStart, 23, x + 0.08, lampEnd, 26, '#fff8d6', { isGlowing: isLit, chamfer: 0.03 });
  }

  // The box on the roof that keeps the air cool
  const [boxStart, boxEnd] = span(0.25, 1.2);
  startShape();
  addBox(RAIL.middle - 0.3, boxStart, 68, RAIL.middle + 0.3, boxEnd, 72.5, shadeColour(shell, -0.16), {
    chamfer: 0.08,
    bevel: 0.05,
  });
  addBox(RAIL.middle - 0.2, boxStart + 0.12, 72.5, RAIL.middle + 0.2, boxEnd - 0.12, 73, MONORAIL_COLOURS.slate);
}

/** Adds the doorway: the floor, the wall at the back with its window and bench, and the roof. */
function addDoorway(shapes: ShapeBuilder, isLit: boolean): void {
  const { startShape, addBox, addGlass, addCylinder } = shapes;
  const { shell, glass, litGlass } = MONORAIL_COLOURS;
  const { doorStart, doorEnd } = TRAIN;
  const inside = isLit ? LIT_INSIDE : INSIDE;
  const light = { isGlowing: isLit };
  addShell(shapes, 'doorway', [0, TRAIN_FLOOR], isLit);
  startShape();
  addBox(BACK + WALL, doorStart, TRAIN_FLOOR - 1, FRONT, doorEnd, TRAIN_FLOOR, shadeColour(INSIDE, -0.22));
  addBox(FRONT - 0.08, doorStart, TRAIN_FLOOR - 1, FRONT, doorEnd, TRAIN_FLOOR + 0.3, COLOURS.mustard);

  // The wall at the back
  startShape('back');
  addBox(BACK, doorStart, TRAIN_FLOOR, BACK + WALL, doorEnd, WINDOW.bottom, shell);
  addBox(BACK, doorStart, WINDOW.top, BACK + WALL, doorEnd, DOOR_TOP, shell);
  addBox(BACK + WALL, doorStart, TRAIN_FLOOR, BACK + WALL + 0.01, doorEnd, WINDOW.bottom, inside, light);
  addBox(BACK + WALL, doorStart, WINDOW.top, BACK + WALL + 0.01, doorEnd, DOOR_TOP, inside, light);
  addBox(BACK, doorStart, 30, BACK + 0.01, doorEnd, WINDOW.bottom, COLOURS.coral);
  addGlass(
    BACK + 0.01,
    doorStart,
    WINDOW.bottom,
    BACK + WALL,
    doorEnd,
    WINDOW.top,
    isLit ? litGlass : glass,
    0.5,
    light,
  );
  startShape('back');
  addBox(BACK + WALL, doorStart + 0.12, TRAIN_FLOOR, BACK + WALL + 0.3, doorEnd - 0.12, TRAIN_FLOOR + 7, SEAT, {
    chamfer: 0.04,
    bevel: 0.03,
  });
  addBox(BACK + WALL, doorStart + 0.12, TRAIN_FLOOR + 7, BACK + WALL + 0.08, doorEnd - 0.12, TRAIN_FLOOR + 15, SEAT, {
    bevel: 0.02,
  });

  // The walls on both sides of the doorway, each with a pole to hold on to
  for (const [wall, pole] of [
    [doorStart, doorStart + 0.1],
    [doorEnd - 0.02, doorEnd - 0.1],
  ]) {
    startShape();
    addBox(BACK + WALL, wall, TRAIN_FLOOR, FRONT - 0.02, wall + 0.02, DOOR_TOP, inside, light);
    startShape();
    addCylinder(FRONT - 0.16, pole, 0.025, TRAIN_FLOOR, DOOR_TOP, COLOURS.mustard);
  }

  addShell(shapes, 'doorway', [DOOR_TOP, Infinity], isLit, 'top');

  // An aerial on the roof
  startShape('top');
  addCylinder(RAIL.middle, (doorStart + doorEnd) / 2, 0.16, 70, 72, shadeColour(shell, -0.16), { bevel: 0.05 });
  addCylinder(RAIL.middle, (doorStart + doorEnd) / 2, 0.025, 72, 79, MONORAIL_COLOURS.slate);
  startShape('top');
  addBox(
    RAIL.middle - 0.04,
    (doorStart + doorEnd) / 2 - 0.04,
    79,
    RAIL.middle + 0.04,
    (doorStart + doorEnd) / 2 + 0.04,
    81,
    COLOURS.coral,
    light,
  );

  // The light above the doorway
  startShape('top');
  addBox(
    FRONT - 0.07,
    doorStart + 0.2,
    DOOR_TOP - 1,
    FRONT - 0.03,
    doorEnd - 0.2,
    DOOR_TOP,
    isLit ? litGlass : '#fffdf2',
    light,
  );
}

/** Adds the train. In the dark, its windows and strips give light. */
export function addTrain(shapes: ShapeBuilder, isLit: boolean): void {
  addShell(shapes, 'start', [0, Infinity], isLit);
  addNoseDetails(shapes, -1, isLit);
  addDoorway(shapes, isLit);
  addShell(shapes, 'end', [0, Infinity], isLit);
  addNoseDetails(shapes, 1, isLit);
}
