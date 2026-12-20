import { mixColours, shadeColour } from '../../drawing/colour';
import { addPole } from '../beamShape';
import { addPanel, type Walls } from '../buildingShape';
import {
  addBlock,
  addCable,
  addDisc,
  addDish,
  addHoop,
  addVent,
  BOARD,
  type Face,
  METAL,
  STEEL,
} from '../cityHouseShape';
import { addNeonSign, addSlidingDoor, CONCRETE, createNeonLight, NEON } from '../cityShape';
import type { ShapeBuilder, SolidDefinition } from '../definition';

// A low hall with a drum as large as a room on top of it, which wears a pair of headphones. Speakers stand on both
// sides of the door, under a row of piano keys.

const MIDDLE = 2.5;

const HALL: Walls = { minX: 0.3, minY: 0.3, maxX: 3.5, maxY: 4.7 };
const HALL_TOP = 52;
const ROOF = HALL_TOP + 3;

/** The drum on the roof, where the songs are recorded. */
const DRUM = { x: 1.9, y: MIDDLE, radius: 1.42, bottom: ROOF, top: ROOF + 42 };
const SHELL = '#c94f93';
const CHROME = '#d7dcea';
const SKIN = '#f3ecdf';
const STICK = '#e8c48c';

/**
 * The headphones: the middle of their ears, how far those are from the middle of the drum, and how far above them the
 * band starts to bend.
 */
const EARS = { z: ROOF + 20, reach: 1.47, radius: 0.6, rise: 13 };
const BAND = '#e9e6f6';

const KEYS = { start: 0.42, end: 4.58, bottom: 47, top: 50, reach: 0.47, count: 28 };
const IVORY = '#f6f1e6';

/** The board of lights on each side, with the sound on it: how far each bar reaches from the middle, per frame. */
const WAVE = { start: 0.62, step: 0.19, middle: 27, width: 0.11 };
const WAVES = [
  [2, 5, 9, 4, 7, 11, 6, 3, 8, 12, 7, 4, 6, 2],
  [3, 7, 6, 8, 5, 9, 10, 5, 6, 9, 10, 6, 3, 4],
  [4, 4, 10, 6, 9, 7, 8, 7, 4, 11, 5, 8, 5, 3],
];

/** The colour of a part of the sound, from the first bar to the last. */
function getWaveColour(part: number): string {
  return part < 0.5 ? mixColours(NEON.cyan, NEON.violet, part * 2) : mixColours(NEON.violet, NEON.pink, part * 2 - 1);
}

/** Adds the hall: dark walls with a glowing edge, and a board of lights on each side that shows the sound. */
function addHall(shapes: ShapeBuilder, frame: number): void {
  const { startShape, addBox } = shapes;
  const { minX, minY, maxX, maxY } = HALL;
  const colour = CONCRETE.plum;
  startShape();
  addBox(minX - 0.05, minY - 0.05, 0, maxX + 0.05, maxY + 0.05, 7, METAL);
  addBlock(shapes, HALL, [7, HALL_TOP], colour);

  // Ribs that keep the sound in
  startShape();

  for (let x = minX + 0.12; x < maxX; x += 0.25) {
    addBox(x, minY - 0.02, 7, x + 0.08, maxY + 0.02, HALL_TOP - 3, shadeColour(colour, -0.12));
  }

  for (let y = minY + 0.12; y < maxY; y += 0.25) {
    addBox(maxX, y, 7, maxX + 0.02, y + 0.08, HALL_TOP - 3, shadeColour(colour, -0.12));
  }

  startShape();
  addBox(maxX + 0.06, minY, HALL_TOP + 0.5, maxX + 0.08, maxY, HALL_TOP + 2, NEON.pink, { isGlowing: true });
  addBox(minX, maxY + 0.06, HALL_TOP + 0.5, maxX, maxY + 0.08, HALL_TOP + 2, NEON.cyan, { isGlowing: true });
  addBox(minX, minY - 0.08, HALL_TOP + 0.5, maxX, minY - 0.06, HALL_TOP + 2, NEON.cyan, { isGlowing: true });

  for (const face of ['left', 'right'] as const) {
    addSoundBoard(shapes, face, WAVES[frame % WAVES.length]);
  }
}

function addSoundBoard(shapes: ShapeBuilder, face: Face, wave: number[]): void {
  const end = WAVE.start + wave.length * WAVE.step;
  shapes.startShape();
  addPanel(shapes, HALL, { face, start: WAVE.start - 0.14, end: end + 0.06, bottom: 11, top: 43, depth: 0.05 }, METAL);
  shapes.startShape();
  addPanel(shapes, HALL, { face, start: WAVE.start - 0.08, end, bottom: 12.5, top: 41.5, depth: 0.06 }, BOARD);
  const line = { face, start: WAVE.start - 0.04, end: end - 0.04, bottom: WAVE.middle - 0.5, top: WAVE.middle + 0.5 };
  addPanel(shapes, HALL, { ...line, depth: 0.065 }, '#4b4580');

  wave.forEach((reach, i) => {
    const start = WAVE.start + i * WAVE.step;
    const bar = { face, start, end: start + WAVE.width, bottom: WAVE.middle - reach, top: WAVE.middle + reach };
    addPanel(shapes, HALL, { ...bar, depth: 0.07 }, getWaveColour(i / (wave.length - 1)), { isGlowing: true });
  });
}

/** Adds a tall speaker beside the door: a large cone below and a small one above. */
function addSpeaker(shapes: ShapeBuilder, y: number): void {
  const { startShape, addBox } = shapes;
  const x = HALL.maxX + 0.16;
  startShape();
  addBox(HALL.maxX, y - 0.48, 5, x, y + 0.48, 45, '#27243f', { bevel: 0.03 });
  addBox(x, y - 0.44, 43, x + 0.01, y + 0.44, 44, NEON.cyan, { isGlowing: true });

  for (const [z, radius, cap] of [
    [19, 0.4, NEON.pink],
    [36, 0.2, NEON.cyan],
  ] as const) {
    startShape();
    addDisc(shapes, 'front', { x, y, z }, radius, 0.02, '#151228');
    startShape();
    addDisc(shapes, 'front', { x: x + 0.02, y, z }, radius * 0.78, 0.02, '#6c6893');
    addDisc(shapes, 'front', { x: x + 0.04, y, z }, radius * 0.52, 0.01, '#565279');
    startShape();
    addDisc(shapes, 'front', { x: x + 0.05, y, z }, radius * 0.3, 0.02, cap, { isGlowing: true });
  }
}

/** Adds the row of piano keys above the door, with light under it. */
function addKeys({ startShape, addBox, addMark }: ShapeBuilder): void {
  const { start, end, bottom, top, reach, count } = KEYS;
  const edge = HALL.maxX + reach;
  const width = (end - start) / count;
  startShape();
  addBox(HALL.maxX, start - 0.04, bottom - 1.5, edge - 0.04, end + 0.04, bottom, METAL);
  addBox(HALL.maxX + 0.08, start + 0.1, bottom - 2.5, edge - 0.1, end - 0.1, bottom - 1.5, '#ffd0e4', {
    isGlowing: true,
  });
  startShape();
  addBox(HALL.maxX, start, bottom, edge, end, top, IVORY);

  for (let i = 1; i < count; i++) {
    addMark({ x: edge, y: start + i * width, z: bottom + 1.5 }, 1, 3, '#a9a3b8');
  }

  // The black keys come in twos and threes.
  startShape();

  for (let i = 1; i < count; i++) {
    if (i % 7 !== 0 && i % 7 !== 3) {
      const y = start + i * width;
      addBox(HALL.maxX, y - 0.045, top, edge - 0.2, y + 0.045, top + 1.2, '#221e38');
    }
  }
}

/** Adds the drum, with a ring of windows around it and two sticks on its skin. */
function addDrum(shapes: ShapeBuilder): void {
  const { startShape, addCylinder, addMark, addBall } = shapes;
  const { x, y, radius, bottom, top } = DRUM;
  const count = 16;
  const getPoint = (i: number, z: number, reach = radius) => {
    const angle = ((i + 0.5) / count) * Math.PI * 2;

    return { x: x + Math.cos(angle) * reach, y: y + Math.sin(angle) * reach, z };
  };

  startShape();
  addCylinder(x, y, radius, bottom, top, SHELL);

  // What pulls the skin tight
  for (let i = 0; i < count; i++) {
    addMark(getPoint(i, bottom + 9), 2, 5, CHROME);
    addMark(getPoint(i, top - 8), 2, 5, CHROME);
  }

  startShape();
  addCylinder(x, y, radius + 0.015, bottom + 15, top - 15, '#9ff4ff', { isGlowing: true });

  for (let i = 0; i < count * 2; i++) {
    addMark(getPoint(i / 2, (bottom + top) / 2, radius + 0.015), 1, top - bottom - 30, shadeColour(SHELL, -0.3));
  }

  for (const z of [bottom, top - 4]) {
    startShape();
    addCylinder(x, y, radius + 0.05, z, z + 4, CHROME);
  }

  startShape();
  addCylinder(x, y, radius - 0.04, top, top + 0.6, SKIN);

  for (const [side, colour] of [
    [-1, STICK],
    [1, shadeColour(STICK, -0.08)],
  ] as const) {
    const from = { x: x - 0.75, y: y + side * 0.62, z: top + 2 };
    const to = { x: x + 0.95, y: y - side * 0.5, z: top + 2 };
    startShape();
    addPole(shapes, [from, to], 0.055, colour, 0.02);
    addBall({ ...to, z: to.z + 0.5 }, { x: 0.08, y: 0.08, z: 1.6 }, colour);
  }
}

/** Adds the headphones that the drum wears: an ear on each side, and the band over the top. */
function addHeadphones(shapes: ShapeBuilder): void {
  const { startShape, addBox } = shapes;
  const centre = { x: DRUM.x, y: DRUM.y, z: EARS.z + EARS.rise };
  const bandRadius = EARS.reach + 0.14;
  startShape();
  addHoop(shapes, { centre, radius: bandRadius, arc: [-90, 90], width: 0.44, thickness: 4 }, BAND);
  startShape();
  addHoop(shapes, { centre, radius: bandRadius - 0.14, arc: [-40, 40], width: 0.5, thickness: 3 }, NEON.pink);

  for (const [side, face] of [
    [-1, 'left'],
    [1, 'right'],
  ] as const) {
    const y = DRUM.y + side * EARS.reach;
    const ear = (reach: number) => ({ x: DRUM.x, y: y + side * reach, z: EARS.z });
    startShape();
    addBox(DRUM.x - 0.1, y + side * 0.14 - 0.05, EARS.z + 6, DRUM.x + 0.1, y + side * 0.14 + 0.05, centre.z + 1, STEEL);
    startShape();
    addDisc(shapes, face, ear(-0.06), EARS.radius, 0.1, '#6a6690');
    startShape();
    addDisc(shapes, face, ear(0.04), EARS.radius - 0.05, 0.2, '#3b3862', { taper: 0.06 });
    startShape();
    addDisc(shapes, face, ear(0.24), EARS.radius - 0.16, 0.02, NEON.pink, { isGlowing: true });
    startShape();
    addDisc(shapes, face, ear(0.26), EARS.radius - 0.3, 0.02, '#2a2748');
  }
}

/** Adds two notes of neon on a mast, as if they come out of the roof. */
function addNotes({ startShape, addBox, addCylinder }: ShapeBuilder): void {
  const [x, y, z] = [3.1, 0.66, ROOF + 40];
  const note = { isGlowing: true, chamfer: 0.03 };
  startShape();
  addCylinder(x, y, 0.06, ROOF, ROOF + 3, METAL);
  addCylinder(x, y, 0.025, ROOF + 3, z + 4, METAL);
  startShape();

  for (const [offset, lift, colour] of [
    [0.2, 0, NEON.cyan],
    [-0.2, 3, NEON.cyan],
  ] as const) {
    addBox(x - 0.03, y + offset, z + lift, x + 0.03, y + offset + 0.2, z + lift + 4, colour, note);
    addBox(x - 0.03, y + offset, z + lift + 3, x + 0.03, y + offset + 0.05, z + lift + 16, colour, { isGlowing: true });
  }

  addBox(x - 0.03, y - 0.2, z + 16, x + 0.03, y + 0.25, z + 19, NEON.cyan, { isGlowing: true });
}

export default {
  name: 'Music studio',
  category: 'scenery',
  width: 4,
  depth: 5,
  height: 130,
  entrance: [4, 2],
  frameCount: 3,
  framesPerSecond: 1.5,
  getLight: () => createNeonLight([4.4, MIDDLE], NEON.pink),
  build(shapes, _variant, frame) {
    addHall(shapes, frame);
    addSlidingDoor(shapes, HALL, MIDDLE, NEON.pink);
    addSpeaker(shapes, 1.02);
    addSpeaker(shapes, 3.98);
    addKeys(shapes);
    addNeonSign(shapes, HALL, { middle: MIDDLE, bottom: 56, icon: 'mixer', neon: NEON.pink });
    addDrum(shapes);
    addHeadphones(shapes);
    addNotes(shapes);
    addDish(shapes, { x: 0.72, y: 4.28, z: ROOF }, 60);
    addVent(shapes, [0.62, 0.7], ROOF, 10);
    addCable(shapes, { x: 3.1, y: 0.66, z: ROOF + 30 }, { x: 0.62, y: 0.7, z: ROOF + 11 }, 4);
  },
} satisfies SolidDefinition;
