import { TILE_LENGTH } from '../config';
import { shadeColour } from '../drawing/colour';
import type { Point3D } from '../types';
import { addPole } from './beamShape';
import type { ShapeBuilder } from './definition';

/** What everything in the inventors' yard is made of. */
export const INVENTOR = {
  brass: '#e0a63c',
  paleBrass: '#f7d583',
  darkBrass: '#a8702c',
  copper: '#d97a4a',
  rust: '#a4503a',
  iron: '#4b4866',
  darkIron: '#34324f',
  steel: '#a3abc4',
  red: '#e4503f',
  teal: '#2fa59a',
  cream: '#f8ecd2',
  lampOn: '#ffe27a',
  lampOff: '#c4cce2',
};

/** The colours of wires that take turns, and of what shows which is next. */
export const WAY_COLOURS = ['#5ec8ff', '#ff9f43'];

export interface CogForm {
  /** In tiles, without the teeth. */
  radius: number;
  /** In tiles. */
  thickness: number;
  toothCount: number;
  colour: string;
  /** How far it is turned, in degrees. */
  angle?: number;
  /** Whether its back looks like its front, for a cog that can be seen from behind. */
  isTwoSided?: boolean;
}

/** An upright cog that looks to the front, around its middle. */
export function addCog(
  { startShape, addBox, addCylinder, turnParts }: ShapeBuilder,
  { x, y, z }: Point3D,
  { radius, thickness, toothCount, colour, angle = 0, isTwoSided = false }: CogForm,
): void {
  const halfDepth = (thickness / 2) * TILE_LENGTH;
  const height = radius * TILE_LENGTH;
  const halfTooth = (radius * Math.PI) / toothCount / 1.9;
  startShape();

  for (let i = 0; i < toothCount; i++) {
    turnParts({ x, y, z }, { sideways: angle + (i * 360) / toothCount }, () =>
      addBox(
        x - thickness / 2,
        y - halfTooth,
        z + height * 0.8,
        x + thickness / 2,
        y + halfTooth,
        z + height + Math.max(1.6, height * 0.24),
        colour,
        { taper: [0, halfTooth * 0.3] },
      ),
    );
  }

  turnParts({ x, y, z }, { forward: -90 }, () => {
    addCylinder(x, y, radius, z - halfDepth, z + halfDepth, colour);
    startShape();
    addCylinder(x, y, radius * 0.62, z + halfDepth, z + halfDepth + 0.6, shadeColour(colour, -0.22));
    startShape();
    addCylinder(x, y, radius * 0.28, z + halfDepth, z + halfDepth + 1.6, shadeColour(colour, 0.3));

    if (isTwoSided) {
      startShape();
      addCylinder(x, y, radius * 0.62, z - halfDepth - 0.6, z - halfDepth, shadeColour(colour, -0.22));
      startShape();
      addCylinder(x, y, radius * 0.28, z - halfDepth - 1.6, z - halfDepth, shadeColour(colour, 0.3));
    }
  });
}

/** A low plinth with a brass edge and rivets on its corners, for something that stands on a spot of its own. */
export function addPlinth({ startShape, addBox, addMark }: ShapeBuilder, colour: string, height = 5): void {
  startShape();
  addBox(0.14, 0.14, 0, 0.86, 0.86, 2, INVENTOR.darkBrass, { chamfer: 0.04 });
  addBox(0.17, 0.17, 2, 0.83, 0.83, height, colour, { chamfer: 0.04, bevel: 0.03 });

  for (const offset of [0.26, 0.74]) {
    addMark({ x: 0.83, y: offset, z: height / 2 + 1 }, 1, 1, INVENTOR.paleBrass);
    addMark({ x: offset, y: 0.83, z: height / 2 + 1 }, 1, 1, INVENTOR.paleBrass);
  }
}

/** Pipes from corner to corner, with a ball and a collar where they bend. */
export function addPipe(shapes: ShapeBuilder, corners: Point3D[], radius: number, colour: string): void {
  const { startShape, addBall } = shapes;
  startShape();
  corners.slice(1).forEach((corner, i) => addPole(shapes, [corners[i], corner], radius, colour));

  for (const corner of corners.slice(1, -1)) {
    const size = radius * 1.35;
    startShape();
    addBall(corner, { x: size, y: size, z: size * TILE_LENGTH }, shadeColour(colour, 0.14));
  }
}

/** A round dial that looks to the front, with a red part and a needle. The share is how far the needle is, from 0 to 1. */
export function addGauge(
  { startShape, addBox, addCylinder, addMark, turnParts }: ShapeBuilder,
  { x, y, z }: Point3D,
  radius: number,
  share: number,
): void {
  turnParts({ x, y, z }, { forward: -90 }, () => {
    startShape();
    addCylinder(x, y, radius, z - 1, z + 1.2, INVENTOR.brass);
    startShape();
    addCylinder(x, y, radius * 0.78, z + 1.2, z + 1.6, INVENTOR.cream);
  });

  const front = x + 1.6 / TILE_LENGTH;
  addMark({ x: front, y: y + radius * 0.5, z: z + radius * 7 }, 1, 2, INVENTOR.red);
  turnParts({ x, y, z }, { sideways: 60 - share * 120 }, () => {
    startShape();
    addBox(front, y - 0.02, z, front + 0.02, y + 0.02, z + radius * TILE_LENGTH * 0.6, INVENTOR.darkIron);
  });
}

/** A large bulb with a glowing wire in it. The point is the bottom of its socket. */
export function addBulb(
  { startShape, addBall, addCylinder, addMark }: ShapeBuilder,
  { x, y, z }: Point3D,
  radius: number,
  isLit: boolean,
): void {
  const height = radius * TILE_LENGTH;
  const glass = isLit ? '#ffe9a6' : '#dbe7ee';
  const middle = z + 3.5 + height * 1.15;
  startShape();
  addCylinder(x, y, radius * 0.55, z, z + 4, INVENTOR.darkBrass);
  startShape();
  addCylinder(x, y, radius * 0.5, z + 3, middle, glass, { taper: -radius * 0.2 });
  addBall({ x, y, z: middle }, { x: radius, y: radius, z: height * 1.1 }, glass);
  addMark({ x: x + radius, y, z: middle }, 3, 1, isLit ? '#ff9f43' : '#8d96b3');
  addMark({ x: x - radius, y, z: middle }, 3, 1, isLit ? '#ff9f43' : '#8d96b3');
  addMark({ x: x + radius * 0.6, y: y - radius * 0.5, z: middle + 1 + height * 0.5 }, 2, 1, '#ffffff');
}

/** A board with the rows and columns of rivets of a metal plate, on the front of something. */
export function addFrontPlate(
  { startShape, addBox, addMark }: ShapeBuilder,
  x: number,
  [startY, endY]: [number, number],
  [bottom, top]: [number, number],
  colour: string,
): void {
  startShape();
  addBox(x, startY, bottom, x + 0.05, endY, top, colour);

  for (const y of [startY + 0.09, endY - 0.09]) {
    for (const z of [bottom + 2, top - 2]) {
      addMark({ x: x + 0.05, y, z }, 1, 1, shadeColour(colour, 0.4));
    }
  }
}

export interface CrateForm {
  /** From the middle to a side, in tiles. */
  halfWidth: number;
  /** In pixels. */
  height: number;
  colour: string;
}

/** A closed crate of boards, with a frame of thicker wood around it. The point is the middle of its bottom. */
export function addCrate(
  { startShape, addBox, addMark }: ShapeBuilder,
  { x, y, z }: Point3D,
  { halfWidth, height, colour }: CrateForm,
): void {
  const inner = halfWidth - 0.03;
  const frame = shadeColour(colour, 0.18);
  const gap = shadeColour(colour, -0.22);
  startShape();
  addBox(x - inner, y - inner, z, x + inner, y + inner, z + height - 1, colour);

  // The gaps between its boards
  for (const offset of [-inner / 3, inner / 3]) {
    for (const side of [-1, 1]) {
      addMark({ x: x + side * inner, y: y + offset, z: z + height / 2 }, 1, Math.round(height) - 6, gap);
      addMark({ x: x + offset, y: y + side * inner, z: z + height / 2 }, 1, Math.round(height) - 6, gap);
    }
  }

  startShape();
  addBox(x - halfWidth, y - halfWidth, z, x + halfWidth, y + halfWidth, z + 3, frame);
  addBox(x - halfWidth, y - halfWidth, z + height - 3, x + halfWidth, y + halfWidth, z + height, frame);

  for (const sideX of [-1, 1]) {
    for (const sideY of [-1, 1]) {
      const cornerX = x + sideX * (halfWidth - 0.04);
      const cornerY = y + sideY * (halfWidth - 0.04);
      addBox(cornerX - 0.04, cornerY - 0.04, z, cornerX + 0.04, cornerY + 0.04, z + height, frame);
    }
  }
}
