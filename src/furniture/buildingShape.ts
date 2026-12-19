import { TILE_LENGTH } from '../config';
import { shadeColour } from '../drawing/colour';
import { ICON_SIZE, type IconName, listIconPixels } from '../drawing/icons';
import { COLOURS } from '../drawing/palette';
import type { BoxShape } from '../drawing/solids';
import type { Vector } from '../types';
import type { FurnitureLight, ShapeBuilder, Surroundings } from './definition';

// What buildings on the grounds are made of. Their front looks towards +x, like that of all furniture.

/** The outside of the walls, in tiles. */
export interface Walls {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

/** The front is at maxX, and the other two are at minY and maxY. Nobody ever sees the back. */
type Face = 'front' | 'left' | 'right';

/** A flat part on a wall. Start and end are a y on the front, and an x on the other faces. */
interface Panel {
  face: Face;
  start: number;
  end: number;
  bottom: number;
  top: number;
  /** How far it sticks out, in tiles. */
  depth: number;
}

interface WindowPlace {
  face: Face;
  middle: number;
  bottom: number;
  width: number;
  height: number;
}

/** The width of a pixel along a wall, in tiles. */
const PIXEL = 1 / 16;

const STONE = '#a7a5b8';
const STEP = '#c9c6d6';
const GLASS = '#8fcbe8';
const LIT_GLASS = '#ffe08a';
const DOOR_TOP = 48;
const ROOF_OVERHANG = 0.22;
const ROOF_ROW_HEIGHT = 5;

/** Version 1 of a building has light behind its windows. */
export function getNightVariant(_state: number, { isDark }: Surroundings): number {
  return isDark ? 1 : 0;
}

/** The light that falls on the ground in front of a door. */
export function createDoorLight(position: Vector): FurnitureLight {
  return { z: 24, position, radius: 64, colour: '#ffd98a', intensity: 0.7 };
}

export function addPanel(
  { addBox }: ShapeBuilder,
  { minY, maxX, maxY }: Walls,
  { face, start, end, bottom, top, depth }: Panel,
  colour: string,
  shape?: BoxShape,
): void {
  if (face === 'front') {
    addBox(maxX, start, bottom, maxX + depth, end, top, colour, shape);
  } else if (face === 'left') {
    addBox(start, minY - depth, bottom, end, minY, top, colour, shape);
  } else {
    addBox(start, maxY, bottom, end, maxY + depth, top, colour, shape);
  }
}

/** Adds walls on a stone base, with another colour along the top. */
export function addWalls(
  { startShape, addBox }: ShapeBuilder,
  { minX, minY, maxX, maxY }: Walls,
  bottom: number,
  top: number,
  colours: { wall: string; trim: string },
): void {
  startShape();
  addBox(minX - 0.06, minY - 0.06, bottom, maxX + 0.06, maxY + 0.06, bottom + 6, STONE);
  startShape();
  addBox(minX, minY, bottom + 6, maxX, maxY, top - 3, colours.wall);
  startShape();
  addBox(minX - 0.05, minY - 0.05, top - 3, maxX + 0.05, maxY + 0.05, top, colours.trim);
}

export function addWindow(
  shapes: ShapeBuilder,
  walls: Walls,
  { face, middle, bottom, width, height }: WindowPlace,
  isLit: boolean,
): void {
  const start = middle - width / 2;
  const end = middle + width / 2;
  const top = bottom + height;
  shapes.startShape();
  addPanel(shapes, walls, { face, start, end, bottom, top, depth: 0.04 }, COLOURS.cream);

  const pane = { start: start + PIXEL * 2, end: end - PIXEL * 2, bottom: bottom + 2, top: top - 2 };
  addPanel(shapes, walls, { face, ...pane, depth: 0.05 }, isLit ? LIT_GLASS : GLASS, { isGlowing: isLit });

  const bar = { start: middle - PIXEL / 2, end: middle + PIXEL / 2, bottom, top };
  addPanel(shapes, walls, { face, ...bar, depth: 0.06 }, COLOURS.cream);

  shapes.startShape();
  const sill = { start: start - PIXEL, end: end + PIXEL, bottom: bottom - 2, top: bottom };
  addPanel(shapes, walls, { face, ...sill, depth: 0.12 }, COLOURS.cream);
}

/** Adds windows in a row to both sides of a building. */
export function addSideWindows(
  shapes: ShapeBuilder,
  walls: Walls,
  middles: number[],
  size: Pick<WindowPlace, 'bottom' | 'width' | 'height'>,
  isLit: boolean,
): void {
  for (const face of ['left', 'right'] as const) {
    for (const middle of middles) {
      addWindow(shapes, walls, { face, middle, ...size }, isLit);
    }
  }
}

/** Adds a double door to the front, with a step. */
export function addDoor(shapes: ShapeBuilder, walls: Walls, middle: number, colour: string, isLit: boolean): void {
  const { startShape, addBox, addMark } = shapes;
  const { maxX } = walls;
  startShape();
  addBox(maxX, middle - 0.8, 0, maxX + 0.28, middle + 0.8, 3, STEP);
  startShape();
  const frame = { start: middle - 0.64, end: middle + 0.64, bottom: 3, top: DOOR_TOP + 3 };
  addPanel(shapes, walls, { face: 'front', ...frame, depth: 0.05 }, COLOURS.cream);

  for (const side of [-1, 1]) {
    const start = side < 0 ? middle - 0.54 : middle + 0.02;
    const end = start + 0.52;
    startShape();
    addPanel(shapes, walls, { face: 'front', start, end, bottom: 3, top: DOOR_TOP, depth: 0.08 }, colour);
    addMark({ x: maxX + 0.08, y: middle + side * 0.12, z: 23 }, 1, 3, COLOURS.mustard);
    startShape();
    const pane = { start: start + 0.12, end: end - 0.12, bottom: 28, top: DOOR_TOP - 5 };
    addPanel(shapes, walls, { face: 'front', ...pane, depth: 0.1 }, isLit ? LIT_GLASS : GLASS, { isGlowing: isLit });
  }
}

/** Adds a board to the front with the icon of the place on it, for players who don't read well yet. */
export function addSign(
  shapes: ShapeBuilder,
  walls: Walls,
  middle: number,
  bottom: number,
  icon: IconName,
  colour: string,
): void {
  const { startShape, addMark } = shapes;
  const board = { start: middle - 0.48, end: middle + 0.48, bottom, top: bottom + ICON_SIZE + 6 };
  startShape();
  addPanel(shapes, walls, { face: 'front', ...board, depth: 0.1 }, COLOURS.cream);

  startShape();
  const surface = { start: board.start + PIXEL, end: board.end - PIXEL, bottom: bottom + 1, top: board.top - 1 };
  addPanel(shapes, walls, { face: 'front', ...surface, depth: 0.12 }, colour);

  for (const { x, y, colour: pixelColour } of listIconPixels(icon)) {
    const point = {
      x: walls.maxX + 0.12,
      y: middle + (Math.floor(ICON_SIZE / 2) - x) * PIXEL,
      z: bottom + 3 + ICON_SIZE - y,
    };
    addMark(point, 1, 1, pixelColour);
  }
}

/** Adds a roof that slopes up from all four sides, in rows of tiles. */
export function addHipRoof(
  { startShape, addBox }: ShapeBuilder,
  { minX, minY, maxX, maxY }: Walls,
  bottom: number,
  height: number,
  colour: string,
): void {
  const rowCount = Math.ceil(height / ROOF_ROW_HEIGHT);

  // It stops before the ridge, so that the roof has a flat top.
  const reach = (Math.min(maxX - minX, maxY - minY) / 2 + ROOF_OVERHANG) * 0.86;

  for (let i = 0; i < rowCount; i++) {
    const inset = (i / rowCount) * reach - ROOF_OVERHANG;
    const z = bottom + i * ROOF_ROW_HEIGHT;
    const rowColour = shadeColour(colour, i % 2 ? 0.05 : -0.03);
    startShape();
    addBox(minX + inset, minY + inset, z, maxX - inset, maxY - inset, z + ROOF_ROW_HEIGHT, rowColour, {
      taper: reach / rowCount,
    });
  }
}

/** Adds a roof of two sides, with its ridge from the front to the back, and the top of the walls under it. */
export function addGableRoof(
  { startShape, addBox, turnParts }: ShapeBuilder,
  { minX, minY, maxX, maxY }: Walls,
  bottom: number,
  height: number,
  colours: { roof: string; wall: string },
): void {
  const middle = (minY + maxY) / 2;
  const halfDepth = middle - minY;
  const rise = height / TILE_LENGTH;
  const angle = (Math.atan2(rise, halfDepth) * 180) / Math.PI;
  const length = Math.hypot(rise, halfDepth) + ROOF_OVERHANG;
  const ridge = { x: minX, y: middle, z: bottom + height };
  startShape();
  addBox(minX, minY, bottom, maxX, maxY, ridge.z, colours.wall, { taper: [0, halfDepth - 0.01] });

  for (const side of [-1, 1]) {
    const start = side < 0 ? middle - length : middle;
    startShape();
    turnParts(ridge, { sideways: -side * angle }, () =>
      addBox(minX - 0.15, start, ridge.z, maxX + 0.2, start + length, ridge.z + 3, colours.roof),
    );
  }

  const ridgeColour = shadeColour(colours.roof, 0.15);
  startShape();
  addBox(minX - 0.16, middle - 0.1, ridge.z + 1, maxX + 0.21, middle + 0.1, ridge.z + 5, ridgeColour);
}
