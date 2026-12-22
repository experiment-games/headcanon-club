import { TILE_HALF_WIDTH } from '../config';
import { mixColours, shadeColour } from '../drawing/colour';
import { createRandom } from '../random';
import type { Point3D } from '../types';
import type { FurnitureLight, ShapeBuilder } from './definition';
import { JOINT_ARMS } from './joints';

/** What everything in the storm drains under the night city is made of. */
export const DRAIN = {
  brick: '#7d6a96',
  darkBrick: '#5d4e78',
  warmBrick: '#8f6a8e',
  coolBrick: '#70739f',
  mortar: '#372e4f',
  stone: '#aaa6c6',
  moss: '#3f9a7c',
  lightMoss: '#6cc99a',
  iron: '#3a3f5c',
  lightIron: '#5f6890',
  gloop: '#7df0b8',
  pink: '#ff6fae',
  cyan: '#5ef2ff',
  lamp: '#ffe2a8',
  hole: '#120f22',
};

/** The dark that the pillars of the storm drains disappear in, which is the colour around every place outside. */
const DARK = '#141230';

/** One pixel along a wall, in tiles. Bricks and their seams are whole pixels, so that every seam is as wide. */
const PIXEL = 1 / TILE_HALF_WIDTH;

/** How high a row of bricks is with its seam, and how long a brick is with its seam, in pixels. */
const ROW = 4;
const BRICK = 8 * PIXEL;

/** How far the bricks stick out of the mortar between them, in tiles. */
const RELIEF = 0.03;

/** How high the stones on top of a wall are, in pixels. */
export const COPING = 3;

/** Where a wall is across its spot, in tiles. It goes from edge to edge along its spot, so that walls are one. */
export const WALL_BAND = { back: 0.32, front: 0.6 };

/** How high the walls are, in pixels: where nobody can be behind them, and where someone is far behind them. */
export const WALL_TOPS = { high: 48, middle: 20 };

export interface WallPart {
  /** Where the wall is across its spot, in tiles. */
  back: number;
  front: number;
  /** Where it starts and ends along y, in tiles. */
  start: number;
  end: number;
  /** How high it is, in pixels, and where its bricks start, which is the floor if left out. */
  top: number;
  bottom?: number;
  /** Whether it goes along x and looks to +y instead. */
  isAlongX?: boolean;
  /** How much of its colour it has lost to the dark at a height, from 0 to 1, for something far away. */
  getDarkness?: (z: number) => number;
}

type AddBox = ShapeBuilder['addBox'];

/** Adds boxes as if x were across the wall and y along it, whichever way the wall goes. */
function getBoxAdder({ addBox }: ShapeBuilder, { isAlongX }: WallPart): AddBox {
  return isAlongX
    ? (minX, minY, minZ, maxX, maxY, maxZ, colour, shape) => {
        const taper = shape?.taper;
        const turned =
          typeof taper === 'object' ? { ...shape, taper: [taper[1], taper[0]] as [number, number] } : shape;
        addBox(minY, minX, minZ, maxY, maxX, maxZ, colour, turned);
      }
    : addBox;
}

function pickBrickColour(random: () => number, row: number): string {
  const kind = random();
  // The lowest rows are damp.
  const usual = row < 2 ? DRAIN.darkBrick : DRAIN.brick;
  const colour = kind < 0.05 ? DRAIN.warmBrick : kind < 0.1 ? DRAIN.coolBrick : usual;

  return shadeColour(colour, random() * 0.16 - 0.08);
}

/**
 * Lays bricks along stretches of a wall, which can be different in every row, such as around an opening. Without
 * those, it is the whole wall. Every brick is a shape of its own that sticks out of the mortar, a little lighter or
 * darker than the next, and every other row starts half a brick further. Bricks are laid from the corner of the spot, so
 * that they go on from one piece of wall to the next. The same seed gives the same bricks.
 */
export function addBricks(
  shapes: ShapeBuilder,
  part: WallPart,
  seed: number,
  listStretches: (z: number) => [from: number, to: number][] = () => [[part.start, part.end]],
): void {
  const { back, front, top, bottom: wallBottom = 0, getDarkness } = part;
  const addBox = getBoxAdder(shapes, part);
  const random = createRandom(seed);
  const darken = (colour: string, z: number) => (getDarkness ? mixColours(colour, DARK, getDarkness(z)) : colour);
  const rows: { index: number; bottom: number; top: number; stretches: [number, number][] }[] = [];

  for (let index = Math.floor(wallBottom / ROW); index * ROW < top; index++) {
    const bottom = Math.max(wallBottom, index * ROW);
    const rowTop = Math.min(top, (index + 1) * ROW);
    rows.push({ index, bottom, top: rowTop, stretches: listStretches((bottom + rowTop) / 2) });
  }

  shapes.startShape();

  for (const row of rows) {
    for (const [from, to] of row.stretches) {
      addBox(back, from, row.bottom, front - RELIEF, to, row.top, darken(DRAIN.mortar, row.bottom));
    }
  }

  for (const row of rows) {
    const shift = row.index % 2 ? BRICK / 2 : 0;
    const brickTop = Math.max(row.bottom + 1, row.top - 1);

    for (const [from, to] of row.stretches) {
      for (let y = Math.floor((from - shift) / BRICK) * BRICK + shift; y < to; y += BRICK) {
        const brickStart = Math.max(from, y);
        const brickEnd = Math.min(to, y + BRICK - PIXEL);
        const colour = darken(pickBrickColour(random, row.index), row.bottom);

        if (brickEnd - brickStart > PIXEL / 2) {
          shapes.startShape();
          addBox(back, brickStart, row.bottom, front, brickEnd, brickTop, colour);
        }
      }
    }
  }
}

/** Adds the stones on top of a wall, a little wider than the wall. They go on to its ends, so that they are one row. */
export function addCoping(shapes: ShapeBuilder, part: WallPart, overhang = 0.04): void {
  const { back, front, start, end, top } = part;
  const addBox = getBoxAdder(shapes, part);
  shapes.startShape();
  addBox(back - overhang, start, top, front + overhang, end, top + COPING - 1, DRAIN.stone);
  addBox(back - overhang, start, top + COPING - 1, front + overhang, end, top + COPING, DRAIN.stone, {
    taper: [0.03, 0],
  });
}

/** A wall of bricks that looks to +x, with stones on top. */
export function addBrickWall(shapes: ShapeBuilder, part: WallPart, seed = 1): void {
  addBricks(shapes, part, seed);
  addCoping(shapes, part);
}

/**
 * Moss along the foot of a wall, where the water comes up when it rains. It grows higher in tufts, and thicker the
 * higher the amount is, from 0 to 1.
 */
export function addMoss(shapes: ShapeBuilder, part: WallPart, seed = 1, amount = 0.5): void {
  const { front, start, end } = part;
  const addBox = getBoxAdder(shapes, part);
  const random = createRandom(seed + 7);
  shapes.startShape();
  addBox(front, start, 0, front + 0.025, end, 2, DRAIN.moss);

  for (let y = start; y < end - PIXEL / 2; y += PIXEL) {
    if (random() < amount) {
      const height = 1 + Math.floor(random() * random() * (4 + amount * 10));
      const colour = random() < 0.25 ? DRAIN.lightMoss : DRAIN.moss;
      addBox(front, y, 2, front + 0.025, Math.min(end, y + PIXEL), 2 + height, colour);
    }
  }
}

/** Moss that hangs down from the stones on top of a wall. */
export function addHangingMoss(shapes: ShapeBuilder, part: WallPart, seed = 1): void {
  const { front, start, end, top } = part;
  const addBox = getBoxAdder(shapes, part);
  const random = createRandom(seed + 19);
  shapes.startShape();

  for (let y = start; y < end - PIXEL / 2; y += PIXEL) {
    if (random() < 0.55) {
      const length = 1 + Math.floor(random() * random() * 12);
      const colour = random() < 0.3 ? DRAIN.lightMoss : DRAIN.moss;
      addBox(front, y, top - length, front + 0.035, Math.min(end, y + PIXEL), top, colour);
    }
  }
}

/** The light of a lamp of the storm drains at a height, which is warm next to all the neon. */
export function getLampLight(z: number, position: [number, number]): FurnitureLight {
  return { z, position, radius: 78, colour: DRAIN.lamp, intensity: 0.85 };
}

/** A lamp in a cage of iron on a wall that looks to +x. The point is where the middle of its back touches the wall. */
export function addWallLamp({ startShape, addBox, addBall }: ShapeBuilder, { x, y, z }: Point3D): void {
  startShape();
  addBox(x, y - 0.13, z - 5, x + 0.03, y + 0.13, z + 6, DRAIN.iron);
  addBox(x, y - 0.1, z + 4, x + 0.17, y + 0.1, z + 6, DRAIN.iron, { taper: [0.02, 0.02] });
  startShape();
  addBall({ x: x + 0.08, y, z: z }, { x: 0.075, y: 0.075, z: 4 }, DRAIN.lamp, {}, { squareness: 2.6 });
  startShape();
  addBox(x + 0.02, y - 0.09, z - 4.5, x + 0.15, y + 0.09, z - 3.5, DRAIN.iron);

  // The bars of the cage
  for (const side of [-0.085, 0.07]) {
    addBox(x + 0.145, y + side, z - 4, x + 0.16, y + side + 0.015, z + 4, DRAIN.iron);
  }
}

/** A lantern on top of something, with a cap of iron. The point is the middle of its foot. */
export function addLantern({ startShape, addBox }: ShapeBuilder, { x, y, z }: Point3D): void {
  startShape();
  addBox(x - 0.11, y - 0.11, z, x + 0.11, y + 0.11, z + 2, DRAIN.iron, { chamfer: 0.03 });
  startShape();
  addBox(x - 0.08, y - 0.08, z + 2, x + 0.08, y + 0.08, z + 9, DRAIN.lamp, { isGlowing: true, chamfer: 0.02 });
  startShape();

  for (const [cornerX, cornerY] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    const postX = x + cornerX * 0.085;
    const postY = y + cornerY * 0.085;
    addBox(postX - 0.012, postY - 0.012, z + 2, postX + 0.012, postY + 0.012, z + 9, DRAIN.iron);
  }

  addBox(x - 0.13, y - 0.13, z + 9, x + 0.13, y + 0.13, z + 11, DRAIN.iron, { taper: 0.03 });
  addBox(x - 0.07, y - 0.07, z + 11, x + 0.07, y + 0.07, z + 13, DRAIN.iron, { taper: 0.05 });
}

/** Where the pier of a corner is across its spot, in tiles. It is thicker than the wall, which runs into it. */
export const PIER = { back: 0.24, front: 0.68 };

/** How much higher the bricks of a pier are than those of the wall, in pixels. */
export const PIER_RISE = 4;

/** Which side of a corner each arm of JOINT_ARMS is on: whether it goes along x, and whether towards the far edge. */
const ARM_SIDES = [
  { isAlongX: true, isFar: true },
  { isAlongX: false, isFar: true },
  { isAlongX: true, isFar: false },
  { isAlongX: false, isFar: false },
];

/** A stretch along a spot, from the edge that it starts at. It goes along y, or along x. */
export interface Stretch {
  start: number;
  end: number;
  isAlongX: boolean;
}

/**
 * The stretches from the middle of a corner to each side on which the wall goes on, for the state of a piece on a
 * corner. They start and end where the pier does, or in the middle without one.
 */
export function listArms(state: number, pier: { back: number; front: number } | null): Stretch[] {
  return JOINT_ARMS.flatMap(({ state: arm }, i): Stretch[] => {
    const { isAlongX, isFar } = ARM_SIDES[i];
    const [start, end] = isFar ? [pier?.front ?? 0.5, 1] : [0, pier?.back ?? 0.5];

    return state & arm ? [{ start, end, isAlongX }] : [];
  });
}

/**
 * A pier of bricks on a corner of the wall, with a short piece of wall to every side on which the wall goes on. The
 * pier is a little higher than the wall.
 */
export function addBrickCorner(shapes: ShapeBuilder, state: number, top: number, seed: number): void {
  listArms(state, PIER).forEach((arm, i) => {
    const part = { ...WALL_BAND, ...arm, top };
    addBrickWall(shapes, part, seed + i * 5);
    addMoss(shapes, part, seed + i);
  });

  const pier: WallPart = { ...PIER, start: PIER.back, end: PIER.front, top: top + PIER_RISE };
  addBricks(shapes, pier, seed + 3);
  addMoss(shapes, pier, seed + 4);
  addMoss(shapes, { ...pier, isAlongX: true }, seed + 5);
  shapes.startShape();
  shapes.addBox(
    PIER.back - 0.04,
    PIER.back - 0.04,
    pier.top,
    PIER.front + 0.04,
    PIER.front + 0.04,
    pier.top + COPING,
    DRAIN.stone,
    {
      bevel: 0.03,
    },
  );
}
