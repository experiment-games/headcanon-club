import { TILE_LENGTH } from '../config';
import type { Turn } from '../drawing/turns';
import type { Point3D } from '../types';
import type { ShapeBuilder } from './definition';

/** How many straight parts a hanging rope is made of. */
const ROPE_PARTS = 6;

const toDegrees = (angle: number) => (angle / Math.PI) * 180;

/** How long something between two points is in pixels, and how to turn it if it stands upright on the first one. */
function aimAt(from: Point3D, to: Point3D): { length: number; turn: Turn } {
  const deltaX = to.x - from.x;
  const deltaY = to.y - from.y;
  const reach = Math.hypot(deltaX, deltaY);
  const rise = (to.z - from.z) / TILE_LENGTH;

  return {
    length: Math.hypot(reach, rise) * TILE_LENGTH,
    turn: { forward: -toDegrees(Math.atan2(reach, rise)), twist: toDegrees(Math.atan2(deltaY, deltaX)) },
  };
}

/** Adds a straight rope between two points. Its thickness is in tiles. Start a shape first. */
export function addRope(
  { addBox, turnParts }: ShapeBuilder,
  from: Point3D,
  to: Point3D,
  thickness: number,
  colour: string,
): void {
  const { length, turn } = aimAt(from, to);
  const half = thickness / 2;
  turnParts(from, turn, () =>
    addBox(from.x - half, from.y - half, from.z, from.x + half, from.y + half, from.z + length, colour),
  );
}

/** Adds a rope that hangs between two points, and sags by a number of pixels. Start a shape first. */
export function addHangingRope(
  shapes: ShapeBuilder,
  [from, to]: [Point3D, Point3D],
  sag: number,
  thickness: number,
  colour: string,
): void {
  const getPoint = (part: number): Point3D => ({
    x: from.x + (to.x - from.x) * part,
    y: from.y + (to.y - from.y) * part,
    z: from.z + (to.z - from.z) * part - sag * 4 * part * (1 - part),
  });

  for (let i = 0; i < ROPE_PARTS; i++) {
    addRope(shapes, getPoint(i / ROPE_PARTS), getPoint((i + 1) / ROPE_PARTS), thickness, colour);
  }
}

/** Adds a round pole between two points, which gets thinner by the taper towards its end. Start a shape first. */
export function addPole(
  { addCylinder, turnParts }: Pick<ShapeBuilder, 'addCylinder' | 'turnParts'>,
  [from, to]: [Point3D, Point3D],
  radius: number,
  colour: string,
  taper = 0,
): void {
  const { length, turn } = aimAt(from, to);
  turnParts(from, turn, () => addCylinder(from.x, from.y, radius, from.z, from.z + length, colour, { taper }));
}
