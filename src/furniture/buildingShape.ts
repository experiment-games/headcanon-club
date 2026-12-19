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
const ROOF_ROW_HEIGHT = 4;

/** The length of a row of tiles along a slanted roof, in tiles. */
const ROOF_ROW_LENGTH = 0.2;

/** How much lighter or darker the rows of tiles on a roof are, in turn. */
const ROOF_ROW_SHADES = [-0.05, 0.04];

/** How far the steep sides of a mansard roof lean in, in tiles from the eaves. */
const MANSARD_REACH = 0.62;

const AWNING_STRIPE_WIDTH = 0.25;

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

/** Adds a board on each side of a window. */
export function addShutters(
  shapes: ShapeBuilder,
  walls: Walls,
  { face, middle, bottom, width, height }: WindowPlace,
  colour: string,
): void {
  const shutterWidth = PIXEL * 3;

  for (const start of [middle - width / 2 - shutterWidth, middle + width / 2]) {
    const shutter = { start, end: start + shutterWidth, bottom: bottom - 1, top: bottom + height + 1 };
    shapes.startShape();
    addPanel(shapes, walls, { face, ...shutter, depth: 0.03 }, colour);
    addPanel(shapes, walls, { face, ...shutter, bottom: bottom + height / 2, depth: 0.04 }, shadeColour(colour, 0.12));
  }
}

/** Adds a box with flowers under a window. */
export function addFlowerBox(shapes: ShapeBuilder, walls: Walls, face: Face, middle: number, bottom: number): void {
  const box = { start: middle - 0.4, end: middle + 0.4, bottom, top: bottom + 4 };
  shapes.startShape();
  addPanel(shapes, walls, { face, ...box, depth: 0.2 }, COLOURS.darkWood);

  for (let i = 0; i < 4; i++) {
    const along = middle - 0.3 + i * 0.2;
    const flower = { start: along - 0.1, end: along + 0.1, bottom: bottom + 3, top: bottom + 7 };
    shapes.startShape();
    addPanel(shapes, walls, { face, ...flower, depth: 0.18 }, i % 2 ? COLOURS.lightLeaf : COLOURS.coral, {
      chamfer: 0.04,
      bevel: 0.03,
    });
  }
}

/** Adds a lamp to the front, which burns when it is dark. */
export function addLantern(shapes: ShapeBuilder, { maxX }: Walls, y: number, bottom: number, isLit: boolean): void {
  const { startShape, addBox } = shapes;
  startShape();
  addBox(maxX, y - 0.03, bottom + 6, maxX + 0.14, y + 0.03, bottom + 8, COLOURS.dark);
  addBox(maxX + 0.04, y - 0.09, bottom + 5, maxX + 0.22, y + 0.09, bottom + 7, COLOURS.dark, { taper: 0.04 });
  addBox(maxX + 0.07, y - 0.06, bottom, maxX + 0.19, y + 0.06, bottom + 5, isLit ? LIT_GLASS : '#fff3c4', {
    isGlowing: isLit,
  });
}

/** Adds striped cloth that slopes down from the front. */
export function addAwning(
  { startShape, addBox, turnParts }: ShapeBuilder,
  { maxX }: Walls,
  place: { start: number; end: number; top: number; depth: number; drop: number },
  colours: [string, string],
): void {
  const { start, end, top, depth, drop } = place;
  const stripeCount = Math.round((end - start) / AWNING_STRIPE_WIDTH);
  const stripeWidth = (end - start) / stripeCount;
  const angle = (Math.atan2(drop / TILE_LENGTH, depth) * 180) / Math.PI;
  const length = Math.hypot(drop / TILE_LENGTH, depth);
  startShape();

  for (let i = 0; i < stripeCount; i++) {
    const stripeStart = start + i * stripeWidth;
    const colour = colours[i % 2];
    turnParts({ x: maxX, y: stripeStart, z: top }, { forward: -angle }, () =>
      addBox(maxX, stripeStart, top - 2, maxX + length, stripeStart + stripeWidth, top, colour),
    );
    addBox(
      maxX + depth - 0.04,
      stripeStart,
      top - drop - 4,
      maxX + depth,
      stripeStart + stripeWidth,
      top - drop,
      colour,
    );
  }
}

/** Adds a chimney with a rim. */
export function addChimney(
  { startShape, addBox }: ShapeBuilder,
  [x, y]: Vector,
  bottom: number,
  top: number,
  colour: string,
): void {
  startShape();
  addBox(x - 0.22, y - 0.22, bottom, x + 0.22, y + 0.22, top - 3, colour);
  startShape();
  addBox(x - 0.27, y - 0.27, top - 3, x + 0.27, y + 0.27, top, COLOURS.cream);
  startShape();
  addBox(x - 0.14, y - 0.14, top, x + 0.14, y + 0.14, top + 3, shadeColour(colour, -0.25));
}

/**
 * Adds rows of tiles that slope up from all four sides, until they are a reach away from the eaves. Returns how far
 * the top of the last row is from the walls, in tiles.
 */
function addRoofRows(
  { startShape, addBox }: ShapeBuilder,
  { minX, minY, maxX, maxY }: Walls,
  bottom: number,
  height: number,
  reach: number,
  colour: string,
): number {
  const rowCount = Math.ceil(height / ROOF_ROW_HEIGHT);
  startShape();
  addBox(minX - 0.14, minY - 0.14, bottom - 2, maxX + 0.14, maxY + 0.14, bottom, COLOURS.cream);

  for (let i = 0; i < rowCount; i++) {
    const inset = (i / rowCount) * reach - ROOF_OVERHANG;
    const z = bottom + i * ROOF_ROW_HEIGHT;
    const rowColour = shadeColour(colour, ROOF_ROW_SHADES[i % ROOF_ROW_SHADES.length]);
    startShape();
    addBox(minX + inset, minY + inset, z, maxX - inset, maxY - inset, z + ROOF_ROW_HEIGHT, rowColour, {
      taper: reach / rowCount,
    });
  }

  return reach - ROOF_OVERHANG;
}

/** Adds a roof that slopes up from all four sides, in rows of tiles, with a cap along its ridge. */
export function addHipRoof(shapes: ShapeBuilder, walls: Walls, bottom: number, height: number, colour: string): void {
  const { minX, minY, maxX, maxY } = walls;

  // It stops just before the ridge, where the cap lies.
  const reach = (Math.min(maxX - minX, maxY - minY) / 2 + ROOF_OVERHANG) * 0.94;
  const inset = addRoofRows(shapes, walls, bottom, height, reach, colour) - 0.08;
  const top = bottom + Math.ceil(height / ROOF_ROW_HEIGHT) * ROOF_ROW_HEIGHT;
  shapes.startShape();
  shapes.addBox(minX + inset, minY + inset, top - 1, maxX - inset, maxY - inset, top + 1, shadeColour(colour, 0.2), {
    bevel: 0.04,
  });
}

/** Adds a roof with steep sides that hold rooms, and a low top. */
export function addMansardRoof(
  shapes: ShapeBuilder,
  walls: Walls,
  bottom: number,
  height: number,
  colour: string,
): void {
  const { startShape, addBox } = shapes;
  const { minX, minY, maxX, maxY } = walls;
  const inset = addRoofRows(shapes, walls, bottom, height, MANSARD_REACH, colour);
  const top = bottom + Math.ceil(height / ROOF_ROW_HEIGHT) * ROOF_ROW_HEIGHT;
  startShape();
  addBox(
    minX + inset - 0.06,
    minY + inset - 0.06,
    top,
    maxX - inset + 0.06,
    maxY - inset + 0.06,
    top + 2,
    COLOURS.cream,
  );
  startShape();
  addBox(minX + inset, minY + inset, top + 2, maxX - inset, maxY - inset, top + 8, shadeColour(colour, 0.06), {
    taper: Math.min(maxX - minX, maxY - minY) / 2 - inset - 0.3,
  });
}

/** Where a roof starts and ends, along y and in height. */
interface RoofEdge {
  y: number;
  z: number;
}

/**
 * Adds one side of a roof in rows of tiles, from a ridge that runs from the back to the front, down to its eave. A
 * trim is the colour of the board along its front edge.
 */
export function addRoofSlope(
  { addBox, turnParts }: ShapeBuilder,
  { minX, maxX }: Pick<Walls, 'minX' | 'maxX'>,
  ridge: RoofEdge,
  eave: RoofEdge,
  colour: string,
  trim?: string,
): void {
  const side = Math.sign(eave.y - ridge.y);
  const run = Math.abs(eave.y - ridge.y);
  const rise = (ridge.z - eave.z) / TILE_LENGTH;
  const angle = (Math.atan2(rise, run) * 180) / Math.PI;
  const length = Math.hypot(rise, run);
  const rowCount = Math.max(1, Math.round(length / ROOF_ROW_LENGTH));
  const rowLength = length / rowCount;
  const boardStart = trim ? maxX - 0.07 : maxX;

  turnParts({ x: minX, y: ridge.y, z: ridge.z }, { sideways: -side * angle }, () => {
    for (let i = 0; i < rowCount; i++) {
      const start = ridge.y + side * i * rowLength;
      const end = start + side * rowLength;
      const rowColour = shadeColour(colour, ROOF_ROW_SHADES[i % ROOF_ROW_SHADES.length]);
      addBox(minX, Math.min(start, end), ridge.z, boardStart, Math.max(start, end), ridge.z + 3, rowColour);
    }

    if (trim) {
      const end = ridge.y + side * length;
      addBox(boardStart, Math.min(ridge.y, end), ridge.z - 1, maxX, Math.max(ridge.y, end), ridge.z + 3, trim);
    }
  });
}

/** How far a gable roof reaches past the walls, in tiles. */
export interface GableOverhang {
  front: number;
  back: number;
  side: number;
}

const GABLE_OVERHANG: GableOverhang = { front: 0.2, back: 0.15, side: ROOF_OVERHANG };

/** Adds a roof of two sides, with its ridge from the front to the back, and the top of the walls under it. */
export function addGableRoof(
  shapes: ShapeBuilder,
  { minX, minY, maxX, maxY }: Walls,
  bottom: number,
  height: number,
  colours: { roof: string; wall: string; trim?: string },
  overhang: GableOverhang = GABLE_OVERHANG,
): void {
  const { startShape, addBox } = shapes;
  const middle = (minY + maxY) / 2;
  const halfDepth = middle - minY;
  const ridge = { y: middle, z: bottom + height };
  const span = { minX: minX - overhang.back, maxX: maxX + overhang.front };
  const eaveDrop = (overhang.side * height) / halfDepth;
  startShape();
  addBox(minX, minY, bottom, maxX, maxY, ridge.z, colours.wall, { taper: [0, halfDepth - 0.01] });

  for (const side of [-1, 1]) {
    const eave = { y: middle + side * (halfDepth + overhang.side), z: bottom - eaveDrop };
    startShape();
    addRoofSlope(shapes, span, ridge, eave, colours.roof, colours.trim);
  }

  const ridgeColour = shadeColour(colours.roof, 0.15);
  startShape();
  addBox(span.minX - 0.01, middle - 0.1, ridge.z + 1, span.maxX + 0.01, middle + 0.1, ridge.z + 5, ridgeColour);
}

/** A small window that stands on a roof and looks to the front. */
interface DormerPlace {
  /** Where its front is. */
  x: number;
  middle: number;
  bottom: number;
  width: number;
  height: number;
  /** How far it goes back into the roof, in tiles. */
  depth: number;
}

export function addDormer(
  shapes: ShapeBuilder,
  { x, middle, bottom, width, height, depth }: DormerPlace,
  colours: { roof: string; wall: string; trim?: string },
  isLit: boolean,
): void {
  const walls = { minX: x - depth, maxX: x, minY: middle - width / 2, maxY: middle + width / 2 };
  shapes.startShape();
  shapes.addBox(walls.minX, walls.minY, bottom, walls.maxX, walls.maxY, bottom + height, colours.wall);
  addWindow(
    shapes,
    walls,
    { face: 'front', middle, bottom: bottom + 3, width: width - 0.2, height: height - 3 },
    isLit,
  );
  addGableRoof(shapes, walls, bottom + height, width * 9, colours, { front: 0.1, back: 0, side: 0.1 });
}
