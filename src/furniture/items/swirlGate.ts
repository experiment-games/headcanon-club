import { TILE_LENGTH } from '../../config';
import type { ShapeBuilder, SolidDefinition } from '../definition';
import { addCog, INVENTOR } from '../inventorShape';

const LENGTH = 3;
const MIDDLE = LENGTH / 2;

/** The ring, in tiles. It stands on the threshold, which is this many pixels high. */
const RING_RADIUS = 1.15;
const RING_THICKNESS = 0.2;
const RING_SEGMENTS = 24;
const THRESHOLD_TOP = 3;
const CENTRE_Z = THRESHOLD_TOP + RING_RADIUS * TILE_LENGTH;

/** What fills the ring, in tiles. */
const INSIDE_RADIUS = RING_RADIUS - RING_THICKNESS + 0.02;

/** The lamps on the ring, by how far they are around from the top, in degrees. None are at the bottom. */
const LAMP_ANGLES = [-150, -120, -90, -60, -30, 0, 30, 60, 90, 120, 150];

const FRAME_COUNT = 8;

/** The swirl has this many arms, so it looks the same again after a turn of 1 / ARM_COUNT. */
const ARM_COUNT = 3;
const DOTS_PER_ARM = 6;

/** How far each next dot of an arm is turned from the one before it, in degrees. */
const ARM_TWIST = 38;

const SWIRL = { deep: '#2a7f86', middle: '#4fd1b8', light: '#9fe7c4', white: '#fffdf6' };
const RED_LAMP = '#ff6b5a';

/** A point on the face of the gate, at an angle from the top and a distance from the middle in tiles. */
function getFacePoint(angle: number, distance: number): { y: number; z: number } {
  const radians = (angle * Math.PI) / 180;

  return { y: MIDDLE + Math.sin(radians) * distance, z: CENTRE_Z + Math.cos(radians) * distance * TILE_LENGTH };
}

/** A round plate that looks to the front, from one depth to another in tiles. */
function addPlate(
  { addCylinder, turnParts }: ShapeBuilder,
  radius: number,
  [back, front]: [number, number],
  colour: string,
  isGlowing = false,
): void {
  const pivot = { x: 0.5, y: MIDDLE, z: CENTRE_Z };

  // Turned forward, the height of an upright cylinder goes towards the front, in pixels instead of tiles.
  turnParts(pivot, { forward: -90 }, () =>
    addCylinder(
      0.5,
      MIDDLE,
      radius,
      CENTRE_Z + (back - 0.5) * TILE_LENGTH,
      CENTRE_Z + (front - 0.5) * TILE_LENGTH,
      colour,
      { isGlowing },
    ),
  );
}

/** The threshold, the two feet that hold the ring, and the ring itself, patched from brass and copper. */
function addFrame(shapes: ShapeBuilder): void {
  const { startShape, addBox, addMark, turnParts } = shapes;
  startShape();
  addBox(0.22, 0.12, 0, 0.78, LENGTH - 0.12, THRESHOLD_TOP, INVENTOR.darkIron, { bevel: 0.03 });

  for (const y of [0.32, LENGTH - 0.32]) {
    startShape();
    addBox(0.28, y - 0.17, THRESHOLD_TOP, 0.72, y + 0.17, 17, INVENTOR.iron, { taper: [0.05, 0.03] });
    addBox(0.26, y - 0.19, 7, 0.74, y + 0.19, 9, INVENTOR.brass);
    addMark({ x: 0.74, y, z: 13 }, 1, 1, INVENTOR.paleBrass);
  }

  const halfLength = Math.tan(Math.PI / RING_SEGMENTS) * RING_RADIUS;
  startShape();

  for (let i = 0; i < RING_SEGMENTS; i++) {
    const colour = i % 6 === 0 ? INVENTOR.darkBrass : i % 2 ? INVENTOR.copper : INVENTOR.brass;
    turnParts({ x: 0.5, y: MIDDLE, z: CENTRE_Z }, { sideways: (i * 360) / RING_SEGMENTS }, () =>
      addBox(
        0.36,
        MIDDLE - halfLength,
        CENTRE_Z + (RING_RADIUS - RING_THICKNESS) * TILE_LENGTH,
        0.64,
        MIDDLE + halfLength,
        CENTRE_Z + RING_RADIUS * TILE_LENGTH,
        colour,
      ),
    );
  }
}

/** How far apart the lamps that run around the open gate are, in lamps. */
const RUNNING_STEP = 4;

/** Lamps around the front of the ring. Closed, every other one is red. Open, they are all on, and some run around. */
function addLamps({ startShape, addBox }: ShapeBuilder, isOpen: boolean, frame: number): void {
  LAMP_ANGLES.forEach((angle, i) => {
    const { y, z } = getFacePoint(angle, RING_RADIUS - RING_THICKNESS / 2);
    const isRunning = isOpen && i % RUNNING_STEP === frame % RUNNING_STEP;
    const colour = isOpen ? (isRunning ? SWIRL.white : INVENTOR.lampOn) : i % 2 ? INVENTOR.lampOff : RED_LAMP;
    startShape();
    addBox(0.62, y - 0.06, z - 1.2, 0.69, y + 0.06, z + 1.2, colour, { isGlowing: colour !== INVENTOR.lampOff });
  });
}

/** An iron shutter in the ring, locked with a cog. */
function addShutter(shapes: ShapeBuilder): void {
  const { startShape, addBox } = shapes;
  startShape();
  addPlate(shapes, INSIDE_RADIUS, [0.44, 0.56], INVENTOR.darkIron);
  startShape();
  addPlate(shapes, INSIDE_RADIUS * 0.8, [0.56, 0.58], INVENTOR.iron);
  startShape();
  addBox(
    0.58,
    MIDDLE - 0.03,
    CENTRE_Z - INSIDE_RADIUS * 0.8 * TILE_LENGTH,
    0.6,
    MIDDLE + 0.03,
    CENTRE_Z + 15,
    INVENTOR.steel,
  );
  addCog(
    shapes,
    { x: 0.62, y: MIDDLE, z: CENTRE_Z },
    { radius: 0.4, thickness: 0.08, toothCount: 9, colour: INVENTOR.brass, angle: 10 },
  );
}

/** A glowing swirl in the ring, which turns. Its arms of dots grow towards the rim. */
function addSwirl(shapes: ShapeBuilder, frame: number): void {
  const { startShape, addBox } = shapes;
  startShape();
  addPlate(shapes, INSIDE_RADIUS, [0.44, 0.54], SWIRL.deep, true);
  startShape();
  addPlate(shapes, INSIDE_RADIUS * 0.68, [0.54, 0.555], SWIRL.middle, true);
  startShape();
  addPlate(shapes, INSIDE_RADIUS * 0.36, [0.555, 0.57], SWIRL.light, true);

  const turn = frame * (360 / ARM_COUNT / FRAME_COUNT);

  for (let arm = 0; arm < ARM_COUNT; arm++) {
    for (let dot = 0; dot < DOTS_PER_ARM; dot++) {
      const share = (dot + 1) / (DOTS_PER_ARM + 1);
      const { y, z } = getFacePoint(turn + (arm * 360) / ARM_COUNT + dot * ARM_TWIST, INSIDE_RADIUS * share);
      const size = 0.03 + share * 0.05;
      startShape();
      addBox(
        0.58,
        y - size,
        z - size * TILE_LENGTH * 0.7,
        0.61,
        y + size,
        z + size * TILE_LENGTH * 0.7,
        share < 0.5 ? SWIRL.white : SWIRL.light,
        {
          isGlowing: true,
        },
      );
    }
  }
}

/**
 * A round gate in the wall of the scrapyard maze, which takes the player from one map to the next. It is locked until
 * the big robot is happy, and then opens into a glowing swirl. The state is 0 for locked and 1 for open.
 */
export default {
  category: 'scenery',
  isBuilding: true,
  width: 1,
  depth: LENGTH,
  stateCount: 2,
  /** People go through it from the spot in front of its middle. */
  useTile: [1, 1],
  frameCount: FRAME_COUNT,
  framesPerSecond: 6,
  getLight: ({ state }) =>
    state ? { z: CENTRE_Z, position: [0.7, MIDDLE], radius: 64, colour: SWIRL.light, intensity: 0.8 } : null,
  build(shapes, state, frame) {
    const isOpen = state === 1;
    addFrame(shapes);

    if (isOpen) {
      addSwirl(shapes, frame);
    } else {
      addShutter(shapes);
    }

    addLamps(shapes, isOpen, frame);
    // The cog on top turns one tooth in a whole round of frames, while the gate is open.
    addCog(
      shapes,
      { x: 0.5, y: MIDDLE, z: CENTRE_Z + RING_RADIUS * TILE_LENGTH + 3 },
      {
        radius: 0.24,
        thickness: 0.16,
        toothCount: 9,
        colour: INVENTOR.darkBrass,
        angle: isOpen ? (frame * 40) / FRAME_COUNT : 0,
        isTwoSided: true,
      },
    );
  },
} satisfies SolidDefinition;
