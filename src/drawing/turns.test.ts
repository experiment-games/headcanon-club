import { describe, expect, it } from 'vitest';
import { TILE_LENGTH } from '../config';
import { getNormal, turnAround } from './turns';

const PIVOT = { x: 0.5, y: 0.5, z: 20 };
const HANGING = { x: 0.5, y: 0.5, z: 10 };

describe('turning around a point', () => {
  it('swings what hangs below it forward and sideways', () => {
    const forward = turnAround(HANGING, PIVOT, { forward: 90 });
    expect(forward.x).toBeCloseTo(0.5 + 10 / TILE_LENGTH);
    expect(forward.z).toBeCloseTo(20);

    const sideways = turnAround(HANGING, PIVOT, { sideways: 90 });
    expect(sideways.y).toBeCloseTo(0.5 + 10 / TILE_LENGTH);
    expect(sideways.z).toBeCloseTo(20);
  });

  it('twists from +x towards +y', () => {
    const turned = turnAround({ x: 1, y: 0.5, z: 20 }, PIVOT, { twist: 90 });
    expect(turned.x).toBeCloseTo(0.5);
    expect(turned.y).toBeCloseTo(1);
  });
});

describe('the normal of a surface', () => {
  it('points up for a floor', () => {
    const { x, y, z } = getNormal({ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 });
    expect([x, y]).toEqual([0, 0]);
    expect(z).toBeGreaterThan(0);
  });
});
