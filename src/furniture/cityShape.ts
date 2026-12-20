import { shadeColour } from '../drawing/colour';
import type { IconName } from '../drawing/icons';
import { ICON_SIZE, listIconPixels } from '../drawing/icons';
import { createRandom } from '../random';
import type { Vector } from '../types';
import { addPanel, type Walls } from './buildingShape';
import type { FurnitureLight, ShapeBuilder } from './definition';

// What the night city is made of: concrete, glass and neon. It is always evening there, so everything is lit.

export const NEON = { pink: '#ff6fae', cyan: '#5ef2ff', violet: '#b58cff', amber: '#ffc94d', lime: '#b6f26a' };

export const CONCRETE = { slate: '#5a5880', plum: '#6b4f7d', navy: '#43497a', teal: '#3f6a80' };

const WARM_WINDOW = '#ffd98a';
const DARK_WINDOW = '#2c2a4a';
const METAL = '#34324f';

/** The share of the windows that are dark, and that have the light of a screen in them. */
const DARK_SHARE = 0.42;
const SCREEN_SHARE = 0.14;

/** The size of a pixel along a wall, in tiles. */
const PIXEL = 1 / 16;

export function pickWindowColour(random: () => number): string {
  const chance = random();

  if (chance < DARK_SHARE) {
    return DARK_WINDOW;
  }

  return chance < DARK_SHARE + SCREEN_SHARE ? NEON.cyan : WARM_WINDOW;
}

interface Tower {
  walls: Walls;
  bottom: number;
  top: number;
  colour: string;
  /** Decides which windows are lit. */
  seed: number;
}

const WINDOW_STEP = { along: 0.2, up: 8 };

/** Adds a block with small windows on all four sides, for a building that nobody gets close to. */
export function addDistantTower({ startShape, addBox, addMark }: ShapeBuilder, tower: Tower): void {
  const { walls, bottom, top, colour, seed } = tower;
  const { minX, minY, maxX, maxY } = walls;
  const random = createRandom(seed);
  startShape();
  addBox(minX, minY, bottom, maxX, maxY, top, colour);

  for (let z = bottom + 7; z < top - 4; z += WINDOW_STEP.up) {
    for (let y = minY + 0.14; y < maxY - 0.08; y += WINDOW_STEP.along) {
      addMark({ x: maxX, y, z }, 2, 4, pickWindowColour(random));
      addMark({ x: minX, y, z }, 2, 4, pickWindowColour(random));
    }

    for (let x = minX + 0.14; x < maxX - 0.08; x += WINDOW_STEP.along) {
      addMark({ x, y: maxY, z }, 2, 4, pickWindowColour(random));
      addMark({ x, y: minY, z }, 2, 4, pickWindowColour(random));
    }
  }

  startShape();
  addBox(minX - 0.03, minY - 0.03, top, maxX + 0.03, maxY + 0.03, top + 3, shadeColour(colour, -0.2));
}

/** Adds the walls of a building that people can walk up to: concrete with ribs, on a dark base. */
export function addConcreteWalls(
  { startShape, addBox }: ShapeBuilder,
  { minX, minY, maxX, maxY }: Walls,
  top: number,
  colour: string,
): void {
  startShape();
  addBox(minX - 0.05, minY - 0.05, 0, maxX + 0.05, maxY + 0.05, 7, METAL);
  startShape();
  addBox(minX, minY, 7, maxX, maxY, top, colour);

  // Seams between the slabs
  for (let z = 27; z < top - 8; z += 22) {
    addBox(minX - 0.004, minY - 0.004, z, maxX + 0.004, maxY + 0.004, z + 1, shadeColour(colour, -0.16));
  }

  startShape();
  addBox(minX - 0.07, minY - 0.07, top, maxX + 0.07, maxY + 0.07, top + 5, shadeColour(colour, -0.22));
  startShape();
  addBox(minX + 0.1, minY + 0.1, top + 4.5, maxX - 0.1, maxY - 0.1, top + 5.2, shadeColour(colour, -0.34));
}

interface WindowRow {
  face: 'front' | 'left' | 'right';
  bottom: number;
  height: number;
  /** Where the middle of each window is, and how wide they are, in tiles. */
  middles: number[];
  width: number;
}

/** Adds windows with a thin dark frame. Some have a blind that is halfway down. */
export function addCityWindows(
  shapes: ShapeBuilder,
  walls: Walls,
  { face, bottom, height, middles, width }: WindowRow,
  random: () => number,
): void {
  for (const middle of middles) {
    const colour = pickWindowColour(random);
    const [start, end] = [middle - width / 2, middle + width / 2];
    shapes.startShape();
    addPanel(shapes, walls, { face, start, end, bottom, top: bottom + height, depth: 0.04 }, METAL);
    const pane = { start: start + PIXEL, end: end - PIXEL, bottom: bottom + 1, top: bottom + height - 1 };
    addPanel(shapes, walls, { face, ...pane, depth: 0.05 }, colour, { isGlowing: colour !== DARK_WINDOW });

    if (colour !== DARK_WINDOW) {
      const blind = { ...pane, bottom: bottom + height - 2 - Math.floor(random() * (height / 2)) };
      addPanel(shapes, walls, { face, ...blind, depth: 0.055 }, shadeColour(colour, -0.26));
    }

    addPanel(shapes, walls, { face, start: middle - PIXEL / 2, end: middle + PIXEL / 2, ...upright(pane) }, METAL);
  }
}

function upright({ bottom, top }: { bottom: number; top: number }) {
  return { bottom, top, depth: 0.06 };
}

/** Adds a glass door that slides open, with a lit strip above it. */
export function addSlidingDoor(shapes: ShapeBuilder, walls: Walls, middle: number, neon: string): void {
  const { startShape, addBox } = shapes;
  startShape();
  addBox(walls.maxX, middle - 0.84, 0, walls.maxX + 0.26, middle + 0.84, 2, shadeColour(METAL, 0.3));
  addBox(walls.maxX + 0.22, middle - 0.84, 1, walls.maxX + 0.27, middle + 0.84, 2, neon, { isGlowing: true });
  startShape();
  const frame = { start: middle - 0.68, end: middle + 0.68, bottom: 2, top: 48 };
  addPanel(shapes, walls, { face: 'front', ...frame, depth: 0.06 }, METAL);

  for (const side of [-1, 1]) {
    const inner = middle + side * 0.03;
    const outer = middle + side * 0.58;
    const pane = { start: Math.min(inner, outer), end: Math.max(inner, outer), bottom: 3, top: 43 };
    startShape();
    addPanel(shapes, walls, { face: 'front', ...pane, depth: 0.08 }, '#ffe2a0', { isGlowing: true });
    const rail = { ...pane, bottom: 20, top: 22 };
    addPanel(shapes, walls, { face: 'front', ...rail, depth: 0.1 }, METAL);
  }

  startShape();
  addPanel(
    shapes,
    walls,
    { face: 'front', start: middle - 0.62, end: middle + 0.62, bottom: 44, top: 47, depth: 0.1 },
    neon,
    { isGlowing: true },
  );
}

/** Adds a dark board with an icon of neon, and a lit tube around it. Every pixel of the icon is one of the game. */
export function addNeonSign(
  shapes: ShapeBuilder,
  walls: Walls,
  { middle, bottom, icon, neon }: { middle: number; bottom: number; icon: IconName; neon: string },
): void {
  const { startShape, addMark } = shapes;
  const half = (ICON_SIZE / 2 + 3) * PIXEL;
  const board = { start: middle - half, end: middle + half, bottom, top: bottom + ICON_SIZE + 8 };
  startShape();
  addPanel(shapes, walls, { face: 'front', ...board, depth: 0.12 }, neon, { isGlowing: true });
  startShape();
  const inside = { start: board.start + PIXEL, end: board.end - PIXEL, bottom: bottom + 1, top: board.top - 1 };
  addPanel(shapes, walls, { face: 'front', ...inside, depth: 0.14 }, '#1d1938');

  for (const { x, y, colour } of listIconPixels(icon)) {
    const along = middle + (Math.floor(ICON_SIZE / 2) - x) * PIXEL;
    addMark({ x: walls.maxX + 0.14, y: along, z: bottom + 4 + ICON_SIZE - y }, 1, 1, colour);
  }
}

/** Adds a narrow board that sticks out of the front, with icons below each other on both of its sides. */
export function addBladeSign(
  { startShape, addBox, addMark }: ShapeBuilder,
  { x, y, bottom, icons, neon }: { x: number; y: number; bottom: number; icons: IconName[]; neon: string },
): void {
  const width = (ICON_SIZE + 6) * PIXEL;
  const top = bottom + icons.length * (ICON_SIZE + 4) + 4;
  const start = x + 0.12;
  startShape();

  for (const z of [bottom + 4, top - 6]) {
    addBox(x, y - 0.03, z, start, y + 0.03, z + 2, METAL);
  }

  startShape();
  addBox(start, y - 0.07, bottom, start + width, y + 0.07, top, neon, { isGlowing: true });
  startShape();
  addBox(start + PIXEL, y - 0.08, bottom + 1, start + width - PIXEL, y + 0.08, top - 1, '#1d1938');

  icons.forEach((icon, i) => {
    const iconTop = top - 3 - i * (ICON_SIZE + 4);

    for (const { x: column, y: row, colour } of listIconPixels(icon)) {
      addMark({ x: start + (column + 3.5) * PIXEL, y: y + 0.08, z: iconTop - row }, 1, 1, colour);
      addMark({ x: start + (ICON_SIZE - column + 2.5) * PIXEL, y: y - 0.08, z: iconTop - row }, 1, 1, colour);
    }
  });
}

/** Adds a tube of light along the front. */
export function addNeonTube(
  shapes: ShapeBuilder,
  walls: Walls,
  { start, end, bottom }: { start: number; end: number; bottom: number },
  neon: string,
): void {
  shapes.startShape();
  addPanel(shapes, walls, { face: 'front', start, end, bottom, top: bottom + 2, depth: 0.07 }, neon, {
    isGlowing: true,
  });
}

/** Adds what stands on every roof in the city: a box that hums, with a fan in it, and a mast with a light. */
export function addRoofMachines(
  { startShape, addBox, addCylinder, addBall }: ShapeBuilder,
  [x, y]: Vector,
  z: number,
): void {
  startShape();
  addBox(x - 0.36, y - 0.3, z, x + 0.36, y + 0.3, z + 11, '#8d96b3', { bevel: 0.03 });
  startShape();
  addCylinder(x, y, 0.2, z + 11, z + 12, METAL);

  for (const side of [-0.18, -0.06, 0.06, 0.18]) {
    addBox(x + 0.36, y + side - 0.02, z + 2, x + 0.37, y + side + 0.02, z + 9, METAL);
  }

  startShape();
  addCylinder(x - 0.7, y, 0.03, z, z + 26, METAL);
  addBall({ x: x - 0.7, y, z: z + 27 }, { x: 0.06, y: 0.06, z: 1.6 }, NEON.pink);
}

/** The light of neon that falls on the floor. */
export function createNeonLight(position: Vector, colour: string, radius = 70): FurnitureLight {
  return { z: 26, position, radius, colour, intensity: 0.75 };
}
