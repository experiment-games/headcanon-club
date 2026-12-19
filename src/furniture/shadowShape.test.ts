import { describe, expect, it } from 'vitest';
import type { Vector } from '../types';
import { CATALOGUE } from './catalogue';
import { listShadowOutlines } from './shadowShape';

function listOutlines(type: string, rotation: number): Vector[][] {
  const definition = CATALOGUE[type];

  return definition.isFlat || definition.isOnWall ? [] : listShadowOutlines(definition, rotation, 0);
}

/** Whether a point is on the same side of every edge of a convex outline. */
function isInside([x, y]: Vector, outline: Vector[]): boolean {
  const sides = outline.map(([startX, startY], i) => {
    const [endX, endY] = outline[(i + 1) % outline.length];

    return Math.sign((endX - startX) * (y - startY) - (endY - startY) * (x - startX));
  });

  return sides.every((side) => side > 0) || sides.every((side) => side < 0);
}

describe('the shadow of a piece', () => {
  it.each([0, 1, 2, 3])('has no gaps where the spots under a tree meet, at rotation %i', (rotation) => {
    const outlines = listOutlines('tree', rotation);

    for (const point of [
      [1.01, 1.01],
      [1.01, 0.6],
      [0.6, 1.01],
      [1.4, 1.01],
    ] satisfies Vector[]) {
      expect(outlines.some((outline) => isInside(point, outline))).toBe(true);
    }
  });

  it('turns along with the piece', () => {
    const getSize = (rotation: number) => {
      const points = listOutlines('sofa', rotation).flat();

      return [0, 1].map((axis) => Math.max(...points.map((point) => point[axis])));
    };

    const [width, depth] = getSize(0);
    const [turnedWidth, turnedDepth] = getSize(1);
    expect(depth).toBeGreaterThan(width * 1.5);
    expect(turnedWidth).toBeGreaterThan(turnedDepth * 1.5);
  });
});
