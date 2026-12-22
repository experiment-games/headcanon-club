import { TILE_LENGTH } from '../../config';
import type { ShapeBuilder, SolidDefinition } from '../definition';
import { addBricks, addBrickWall, addCoping, addMoss, DRAIN, WALL_BAND, WALL_TOPS, type WallPart } from '../drainShape';

const LENGTH = 3;
const MIDDLE = LENGTH / 2;

/** The shaft up to the street, which is thicker and higher than the wall on both sides of it. */
const SHAFT: WallPart = { back: 0.16, front: 0.72, start: MIDDLE - 0.62, end: MIDDLE + 0.62, top: 74 };

/** The wall on both sides of the shaft. */
const SIDES: WallPart[] = [
  { ...WALL_BAND, start: 0, end: SHAFT.start, top: WALL_TOPS.high },
  { ...WALL_BAND, start: SHAFT.end, end: LENGTH, top: WALL_TOPS.high },
];

/** The opening of the shaft: half as wide as it is, in tiles, where its round top starts, and how deep it is. */
const NICHE = { halfWidth: 0.36, spring: 55, depth: 0.3 };

/** The ladder: where its rails are along the wall, and how far it is behind the front of the shaft. */
const RAILS = [MIDDLE - 0.2, MIDDLE + 0.2];
const LADDER_X = SHAFT.front - 0.1;
const LADDER_TOP = 61;
const RUNG_STEP = 5;

const FRAME_COUNT = 8;

/**
 * The light of the street that falls down the shaft, fading towards the floor: how high each part ends, and its
 * opacity.
 */
const BEAM_PARTS: [bottom: number, opacity: number][] = [
  [48, 0.4],
  [36, 0.32],
  [24, 0.24],
  [12, 0.17],
  [0, 0.1],
];

const BEAM_TOP = 61;
const STREET_LIGHT = '#ffe7a3';

/** Specks of dust that drift down through the light. The frame is the one in which each starts. */
const SPECKS = [
  { y: MIDDLE - 0.15, z: 54, startFrame: 0 },
  { y: MIDDLE + 0.2, z: 42, startFrame: 3 },
  { y: MIDDLE - 0.05, z: 30, startFrame: 5 },
  { y: MIDDLE + 0.1, z: 20, startFrame: 2 },
];

/** How far the opening is wide at a height, in tiles from the middle. 0 above it. */
function getHalfWidth(z: number): number {
  if (z < NICHE.spring) {
    return NICHE.halfWidth;
  }

  const up = (z - NICHE.spring) / TILE_LENGTH;

  return up < NICHE.halfWidth ? Math.sqrt(NICHE.halfWidth * NICHE.halfWidth - up * up) : 0;
}

/** The shaft, with the dark in its opening and a lamp above it that is on when the way to the street is open. */
function addShaft(shapes: ShapeBuilder, isOpen: boolean): void {
  const { startShape, addBox, addBall } = shapes;
  addBricks(shapes, SHAFT, 31, (z) => {
    const half = getHalfWidth(z);

    return half
      ? [
          [SHAFT.start, MIDDLE - half],
          [MIDDLE + half, SHAFT.end],
        ]
      : [[SHAFT.start, SHAFT.end]];
  });
  addCoping(shapes, SHAFT, 0.05);
  startShape();

  for (let z = 0; getHalfWidth(z + 0.5) > 0; z++) {
    const half = getHalfWidth(z + 0.5);
    addBox(SHAFT.back, MIDDLE - half, z, SHAFT.front - NICHE.depth, MIDDLE + half, z + 1, DRAIN.hole, {
      isGlowing: true,
    });
  }

  // A sill of stone, and stones along both sides of the opening
  startShape();
  addBox(
    SHAFT.front - NICHE.depth,
    MIDDLE - NICHE.halfWidth,
    0,
    SHAFT.front + 0.04,
    MIDDLE + NICHE.halfWidth,
    1.5,
    DRAIN.stone,
  );

  for (const side of [-1, 1]) {
    const y = MIDDLE + side * (NICHE.halfWidth + 0.06);

    for (let z = 0; z < NICHE.spring; z += 6) {
      startShape();
      addBox(SHAFT.front - 0.02, y - 0.06, z, SHAFT.front + 0.04, y + 0.06, z + 5.5, DRAIN.stone);
    }
  }

  const lamp = { x: SHAFT.front + 0.03, y: MIDDLE, z: 68 };
  startShape();
  addBox(SHAFT.front, MIDDLE - 0.12, lamp.z - 2.5, lamp.x, MIDDLE + 0.12, lamp.z + 2.5, DRAIN.iron);
  startShape();
  addBall(lamp, { x: 0.07, y: 0.08, z: 2 }, isOpen ? STREET_LIGHT : DRAIN.lightIron);
}

function addLadder({ startShape, addBox }: ShapeBuilder): void {
  for (const y of RAILS) {
    startShape();
    addBox(LADDER_X - 0.03, y - 0.03, 0, LADDER_X + 0.03, y + 0.03, LADDER_TOP, DRAIN.lightIron);
  }

  for (let z = 3; z < LADDER_TOP; z += RUNG_STEP) {
    startShape();
    addBox(LADDER_X - 0.025, RAILS[0], z, LADDER_X + 0.025, RAILS[1], z + 1.2, DRAIN.lightIron);
  }
}

/** The light from the street, with specks of dust in it. */
function addBeam({ startShape, addGlass, addBox }: ShapeBuilder, frame: number): void {
  startShape('top');

  BEAM_PARTS.forEach(([bottom, opacity], i) => {
    const top = i ? BEAM_PARTS[i - 1][0] : BEAM_TOP;
    const spread = (BEAM_TOP - bottom) * 0.004;
    addGlass(
      SHAFT.front - NICHE.depth,
      MIDDLE - NICHE.halfWidth - spread,
      bottom,
      SHAFT.front + 0.1 + spread * 3,
      MIDDLE + NICHE.halfWidth + spread,
      top,
      STREET_LIGHT,
      opacity,
      { isGlowing: true },
    );
  });

  for (const { y, z, startFrame } of SPECKS) {
    const age = (frame - startFrame + FRAME_COUNT) % FRAME_COUNT;
    startShape('top');
    addBox(SHAFT.front + 0.02, y - 0.02, z - age * 2, SHAFT.front + 0.06, y + 0.02, z - age * 2 + 1, '#fffdf6', {
      isGlowing: true,
    });
  }
}

/**
 * A wall of bricks with a shaft up to a manhole in the street, and an iron ladder in it. It is the way in and out of
 * the storm drains. The state is 0 when the manhole is closed, and 1 when the light of the street falls in.
 */
export default {
  category: 'scenery',
  isBuilding: true,
  width: 1,
  depth: LENGTH,
  stateCount: 2,
  /** People go up from the spot in front of its middle. */
  useTile: [1, 1],
  frameCount: FRAME_COUNT,
  framesPerSecond: 4,
  getLight: ({ state }) =>
    state ? { z: 30, position: [0.95, MIDDLE], radius: 70, colour: STREET_LIGHT, intensity: 0.9 } : null,
  build(shapes, state, frame) {
    SIDES.forEach((side, i) => {
      addBrickWall(shapes, side, 33 + i);
      addMoss(shapes, side, 3 + i);
    });
    addShaft(shapes, state === 1);
    addLadder(shapes);

    if (state === 1) {
      addBeam(shapes, frame);
    }
  },
} satisfies SolidDefinition;
