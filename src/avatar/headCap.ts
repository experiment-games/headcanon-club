import type { FloorLimits, Sculptor } from '../drawing/solids';
import type { Point3D } from '../types';
import { HEAD_FORM, HEAD_RADII } from './head';

/** Heights are a part of the size of the head: 0 in its middle, 1 at its top and -1 at its chin. */
type GetCapLimits = (height: number) => FloorLimits | null;

function moveLimit(limit: number | undefined, distance: number): number | undefined {
  return limit === undefined ? undefined : limit + distance;
}

/**
 * Adds a layer that follows the shape of the head, such as hair or a hat. The limits are from the middle of the head,
 * and say how far it comes down at the front, sides and back.
 */
export function addHeadCap(
  { addBall }: Sculptor,
  head: Point3D,
  colour: string,
  thickness: number,
  getLimits: GetCapLimits,
): void {
  const radii: Point3D = {
    x: HEAD_RADII.x + thickness,
    y: HEAD_RADII.y + thickness,
    z: HEAD_RADII.z + thickness * 18,
  };

  const getLimitsAt = (z: number): FloorLimits | null => {
    const limits = getLimits((z - head.z) / HEAD_RADII.z);

    return (
      limits && {
        minX: moveLimit(limits.minX, head.x),
        maxX: moveLimit(limits.maxX, head.x),
        minY: moveLimit(limits.minY, head.y),
        maxY: moveLimit(limits.maxY, head.y),
      }
    );
  };

  addBall({ ...head, x: head.x - 0.015 }, radii, colour, { getLimits: getLimitsAt }, HEAD_FORM);
}
