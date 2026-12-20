import { TILE_LENGTH } from '../config';
import { shadeColour } from '../drawing/colour';
import { ICON_SIZE, type IconName, listIconPixels } from '../drawing/icons';
import type { BoxShape, CylinderShape } from '../drawing/solids';
import type { Point3D, Vector } from '../types';
import { addHangingRope } from './beamShape';
import { addPanel, type Walls } from './buildingShape';
import { NEON } from './cityShape';
import type { ShapeBuilder } from './definition';

// What the houses on the deck of the night city have on their walls and roofs, besides what is in cityShape.ts.

export const METAL = '#34324f';
export const STEEL = '#8d96b3';
export const COPPER = '#b5653f';

/** What a screen or a board is made of where it is not lit. */
export const BOARD = '#1d1938';

/** The front is at maxX, and the other two are at minY and maxY. */
export type Face = 'front' | 'left' | 'right';

/** The size of a pixel along a wall, in tiles. */
export const PIXEL = 1 / 16;

/** A place on a wall: how far along it, and how high. */
interface WallPlace {
  face: Face;
  along: number;
  z: number;
}

/** Where a place on a wall is, at a distance in front of it. */
export function getWallPoint({ minY, maxX, maxY }: Walls, { face, along, z }: WallPlace, depth = 0): Point3D {
  if (face === 'front') {
    return { x: maxX + depth, y: along, z };
  }

  return face === 'left' ? { x: along, y: minY - depth, z } : { x: along, y: maxY + depth, z };
}

/** Which way a step to the right is along a wall, for someone who looks at it. */
function getRightwards(face: Face): number {
  return face === 'right' ? 1 : -1;
}

/** Adds a block with a rim around its roof, so that the roof lies a bit lower than its edge. */
export function addBlock(
  { startShape, addBox }: ShapeBuilder,
  { minX, minY, maxX, maxY }: Walls,
  [bottom, top]: [number, number],
  colour: string,
  rim = shadeColour(colour, -0.24),
): void {
  startShape();
  addBox(minX, minY, bottom, maxX, maxY, top, colour);
  startShape();
  addBox(minX - 0.06, minY - 0.06, top, maxX + 0.06, maxY + 0.06, top + 3, rim);
  startShape();
  addBox(minX + 0.08, minY + 0.08, top + 3, maxX - 0.08, maxY - 0.08, top + 3.4, shadeColour(colour, -0.42));

  for (const [startX, startY, endX, endY] of [
    [minX - 0.06, minY - 0.06, maxX + 0.06, minY + 0.08],
    [minX - 0.06, maxY - 0.08, maxX + 0.06, maxY + 0.06],
    [minX - 0.06, minY - 0.06, minX + 0.08, maxY + 0.06],
    [maxX - 0.08, minY - 0.06, maxX + 0.06, maxY + 0.06],
  ]) {
    addBox(startX, startY, top + 3, endX, endY, top + 6, rim);
  }
}

interface Speckles {
  faces: Face[];
  bottom: number;
  top: number;
  /** How high a row is, in pixels. */
  rowHeight: number;
  /** How many pixels wide a speckle is. */
  width: number;
  /** The share of the places that get one. */
  share: number;
  colours: string[];
}

/** Paints short stripes in rows on the walls that were started last, such as bricks that differ from the others. */
export function addSpeckles(
  { addMark }: ShapeBuilder,
  walls: Walls,
  { faces, bottom, top, rowHeight, width, share, colours }: Speckles,
  random: () => number,
): void {
  const step = (width + 1) * PIXEL;

  for (const face of faces) {
    const [start, end] = face === 'front' ? [walls.minY, walls.maxY] : [walls.minX, walls.maxX];
    let row = 0;

    for (let z = bottom + rowHeight; z <= top; z += rowHeight) {
      row += 1;

      for (let along = start + (row % 2 ? 0.1 : 0.1 + step / 2); along < end - 0.1; along += step) {
        if (random() < share) {
          const colour = colours[Math.floor(random() * colours.length)];
          addMark(getWallPoint(walls, { face, along, z }), width, 1, colour);
        }
      }
    }
  }
}

interface Hoop {
  centre: Point3D;
  /** In tiles. It is as high as it is wide. */
  radius: number;
  /** Where it starts and ends, in degrees from the top towards +y. A whole ring goes from 0 to 360. */
  arc: [number, number];
  /** How wide it is along x, in tiles. */
  width: number;
  /** How thick it is, in pixels. */
  thickness: number;
}

/** Adds a ring that stands upright and faces the front, or a part of one. Start a shape first. */
export function addHoop(
  { addBox, turnParts }: ShapeBuilder,
  { centre, radius, arc: [from, to], width, thickness }: Hoop,
  colour: string,
  shape?: BoxShape,
): void {
  const count = Math.max(3, Math.round(Math.abs(to - from) / 15));
  const step = (to - from) / count;
  const halfLength = radius * Math.tan((Math.abs(step) * Math.PI) / 360) + 0.03;
  const inside = centre.z + radius * TILE_LENGTH - thickness / 2;

  for (let i = 0; i < count; i++) {
    turnParts(centre, { sideways: -(from + (i + 0.5) * step) }, () =>
      addBox(
        centre.x - width / 2,
        centre.y - halfLength,
        inside,
        centre.x + width / 2,
        centre.y + halfLength,
        inside + thickness,
        colour,
        shape,
      ),
    );
  }
}

/** How to turn something that stands upright, so that it points away from a wall. */
const AWAY = { front: { forward: -90 }, left: { sideways: 90 }, right: { sideways: -90 } };

/** Adds a round, flat part that faces away from a wall, such as a porthole. It gets thicker away from the wall. */
export function addDisc(
  { addCylinder, turnParts }: ShapeBuilder,
  face: Face,
  centre: Point3D,
  radius: number,
  thickness: number,
  colour: string,
  shape?: CylinderShape,
): void {
  turnParts(centre, AWAY[face], () =>
    addCylinder(centre.x, centre.y, radius, centre.z, centre.z + thickness * TILE_LENGTH, colour, shape),
  );
}

/** Paints a picture of whole pixels on a wall, on the shape that was started last. Each letter is a pixel. */
export function addPicture(
  { addMark }: ShapeBuilder,
  walls: Walls,
  { face, along, z }: WallPlace,
  rows: string[],
  colours: Record<string, string>,
): void {
  const rightwards = getRightwards(face) * PIXEL;

  rows.forEach((row, i) => {
    [...row].forEach((letter, j) => {
      if (colours[letter]) {
        const place = { face, along: along + (j - Math.floor(row.length / 2)) * rightwards, z: z - i };
        addMark(getWallPoint(walls, place), 1, 1, colours[letter]);
      }
    });
  });
}

/** Adds a dark board with an icon on it and a tube of neon around it, on any wall. The place is its bottom middle. */
export function addIconBoard(
  shapes: ShapeBuilder,
  walls: Walls,
  { face, along, z }: WallPlace,
  icon: IconName,
  neon: string,
): void {
  const half = (ICON_SIZE / 2 + 3) * PIXEL;
  const board = { face, start: along - half, end: along + half, bottom: z, top: z + ICON_SIZE + 8 };
  const inside = { face, start: board.start + PIXEL, end: board.end - PIXEL, bottom: z + 1, top: board.top - 1 };
  const rightwards = getRightwards(face) * PIXEL;
  shapes.startShape();
  addPanel(shapes, walls, { ...board, depth: 0.1 }, neon, { isGlowing: true });
  shapes.startShape();
  addPanel(shapes, walls, { ...inside, depth: 0.12 }, BOARD);

  for (const { x, y, colour } of listIconPixels(icon)) {
    const place = { face, along: along + (x - Math.floor(ICON_SIZE / 2)) * rightwards, z: z + 4 + ICON_SIZE - y };
    shapes.addMark(getWallPoint(walls, place, 0.12), 1, 1, colour);
  }
}

/** Adds a box that keeps a room cool, with a grille and a round fan behind it. */
export function addCooler(shapes: ShapeBuilder, walls: Walls, { face, along, z }: WallPlace): void {
  const { startShape, addMark } = shapes;
  startShape();
  addPanel(shapes, walls, { face, start: along - 0.3, end: along + 0.3, bottom: z, top: z + 8, depth: 0.2 }, STEEL, {
    bevel: 0.02,
  });

  for (let i = -3; i <= 3; i += 2) {
    addMark(getWallPoint(walls, { face, along: along + i * PIXEL, z: z + 4 }, 0.2), 1, 5, METAL);
  }

  startShape();
  addPanel(shapes, walls, { face, start: along - 0.26, end: along + 0.26, bottom: z - 2, top: z, depth: 0.14 }, METAL);
}

/** Adds a pipe up a wall, with rings that hold it. */
export function addWallPipe(
  { startShape, addCylinder }: ShapeBuilder,
  walls: Walls,
  { face, along, z }: WallPlace,
  top: number,
  colour: string,
  radius = 0.05,
): void {
  const { x, y } = getWallPoint(walls, { face, along, z }, radius + 0.01);
  startShape();
  addCylinder(x, y, radius, z, top, colour);

  for (let ring = z + 8; ring < top - 4; ring += 22) {
    addCylinder(x, y, radius + 0.025, ring, ring + 2, METAL);
  }
}

/** Adds a lamp on a short arm, with a shade of glass. */
export function addWallLamp(
  { startShape, addBox }: ShapeBuilder,
  walls: Walls,
  place: WallPlace,
  colour: string,
): void {
  const { x, y, z } = getWallPoint(walls, place, 0.13);
  const wall = getWallPoint(walls, place);
  startShape();
  addBox(
    Math.min(x, wall.x) - 0.02,
    Math.min(y, wall.y) - 0.02,
    z + 5,
    Math.max(x, wall.x) + 0.02,
    Math.max(y, wall.y) + 0.02,
    z + 6.5,
    METAL,
  );
  addBox(x - 0.1, y - 0.1, z + 5, x + 0.1, y + 0.1, z + 7, METAL, { chamfer: 0.04, bevel: 0.04 });
  startShape();
  addBox(x - 0.08, y - 0.08, z, x + 0.08, y + 0.08, z + 5, colour, { isGlowing: true, chamfer: 0.03 });
}

interface Fence {
  /** The corners that it goes along, in order. */
  corners: Vector[];
  z: number;
  height: number;
  /** The colour of the rail on top. */
  rail: string;
  isGlowing?: boolean;
}

/** Adds a railing with thin posts, a bar halfway and a rail on top. */
export function addRailing({ startShape, addBox }: ShapeBuilder, { corners, z, height, rail, isGlowing }: Fence): void {
  startShape();

  for (let i = 1; i < corners.length; i++) {
    const [fromX, fromY] = corners[i - 1];
    const [toX, toY] = corners[i];
    const length = Math.hypot(toX - fromX, toY - fromY);
    const count = Math.max(1, Math.round(length / 0.45));

    for (let post = 0; post <= count; post++) {
      const x = fromX + ((toX - fromX) * post) / count;
      const y = fromY + ((toY - fromY) * post) / count;
      addBox(x - 0.02, y - 0.02, z, x + 0.02, y + 0.02, z + height, METAL);
    }

    const [minX, maxX] = [Math.min(fromX, toX) - 0.015, Math.max(fromX, toX) + 0.015];
    const [minY, maxY] = [Math.min(fromY, toY) - 0.015, Math.max(fromY, toY) + 0.015];
    addBox(minX, minY, z + height / 2 - 0.5, maxX, maxY, z + height / 2 + 0.5, METAL);
  }

  startShape();

  for (let i = 1; i < corners.length; i++) {
    const [fromX, fromY] = corners[i - 1];
    const [toX, toY] = corners[i];
    addBox(
      Math.min(fromX, toX) - 0.03,
      Math.min(fromY, toY) - 0.03,
      z + height,
      Math.max(fromX, toX) + 0.03,
      Math.max(fromY, toY) + 0.03,
      z + height + 1.5,
      rail,
      { isGlowing },
    );
  }
}

/** Adds a thin mast with bars across it and a small light on top. */
export function addAerial(
  { startShape, addBox, addCylinder }: ShapeBuilder,
  [x, y]: Vector,
  [bottom, top]: [number, number],
  light: string = NEON.pink,
): void {
  startShape();
  addCylinder(x, y, 0.07, bottom, bottom + 3, METAL);
  addCylinder(x, y, 0.025, bottom + 3, top, METAL);

  for (const [z, reach] of [
    [top - 6, 0.16],
    [top - 11, 0.24],
    [top - 16, 0.12],
  ]) {
    addBox(x - 0.015, y - reach, z, x + 0.015, y + reach, z + 1, METAL);
  }

  startShape();
  addBox(x - 0.04, y - 0.04, top, x + 0.04, y + 0.04, top + 2.4, light, { isGlowing: true });
}

/** Adds a dish that listens to the sky, on a short foot. It looks up and towards the front. */
export function addDish(
  { startShape, addCylinder, addBox, turnParts }: ShapeBuilder,
  { x, y, z }: Point3D,
  twist: number,
): void {
  startShape();
  addCylinder(x, y, 0.05, z, z + 6, METAL);
  const centre = { x, y, z: z + 7 };
  turnParts(centre, { forward: -52, twist }, () => {
    startShape();
    addCylinder(x, y, 0.1, centre.z, centre.z + 3, '#c9cfe2', { taper: -0.24 });
    startShape();
    addCylinder(x, y, 0.3, centre.z + 3, centre.z + 3.6, '#eef1fa');
    startShape();
    addBox(x - 0.015, y - 0.015, centre.z + 3, x + 0.015, y + 0.015, centre.z + 9, METAL);
    addBox(x - 0.04, y - 0.04, centre.z + 9, x + 0.04, y + 0.04, centre.z + 11, NEON.pink);
  });
}

/** Adds a round vent with a cap, which lets the air of a building out. */
export function addVent({ startShape, addCylinder }: ShapeBuilder, [x, y]: Vector, z: number, height = 7): void {
  startShape();
  addCylinder(x, y, 0.1, z, z + height, STEEL);
  startShape();
  addCylinder(x, y, 0.17, z + height, z + height + 3, shadeColour(STEEL, -0.18), { taper: 0.1 });
}

/** Adds a cable that hangs between two points, and sags by a number of pixels. */
export function addCable(shapes: ShapeBuilder, from: Point3D, to: Point3D, sag: number, colour = METAL): void {
  shapes.startShape();
  addHangingRope(shapes, [from, to], sag, 0.03, colour);
}
