import { describe, expect, it } from 'vitest';
import { createSculptor, getBallWidth } from './solids';

const CENTRE = { x: 0.5, y: 0.5, z: 10 };
const RADII = { x: 0.2, y: 0.2, z: 4 };

describe('the width of a ball', () => {
  it('is largest in the middle, and nothing at the ends', () => {
    expect(getBallWidth({ squareness: 2 }, 0)).toBe(1);
    expect(getBallWidth({ squareness: 2 }, 1)).toBe(0);
    expect(getBallWidth({ squareness: 2 }, -1)).toBe(0);
  });

  it('is nothing outside the ball', () => {
    expect(getBallWidth({ squareness: 3 }, 1.2)).toBe(0);
  });

  it('only changes below the middle for a jaw or a chin', () => {
    const round = getBallWidth({ squareness: 2 }, 0.8);
    expect(getBallWidth({ squareness: 2, jaw: 5 }, 0.8)).toBe(round);
    expect(getBallWidth({ squareness: 2, jaw: 5 }, -0.8)).toBeGreaterThan(round);
    expect(getBallWidth({ squareness: 2, chin: 0.5 }, -0.8)).toBeLessThan(round);
  });
});

describe('the sculptor', () => {
  it('keeps parts of one shape in one group', () => {
    const { model, sculptor } = createSculptor();
    sculptor.startShape();
    sculptor.addBox(0, 0, 0, 1, 1, 1, '#ffffff');
    sculptor.addBox(0, 0, 1, 1, 1, 2, '#ffffff');
    sculptor.startShape(2);
    sculptor.addBox(0, 0, 2, 1, 1, 3, '#ffffff');
    const [first, second, third] = model.solids;

    expect(first.group).toBe(second.group);
    expect(third.group).not.toBe(first.group);
    expect([first.layer, third.layer]).toEqual([0, 2]);
  });

  it('makes only the highest pixel of a box with a bevel smaller', () => {
    const { model, sculptor } = createSculptor();
    sculptor.addBox(0, 0, 0, 1, 1, 5, '#ffffff', { bevel: 0.1 });
    const [main, edge] = model.solids;

    expect([main.minZ, main.maxZ, edge.minZ, edge.maxZ]).toEqual([0, 4, 4, 5]);
    expect(main.top).toEqual(main.bottom);
    expect(Math.max(...edge.top.map(([x]) => x))).toBeCloseTo(0.9);
  });

  it('adds jelly as see-through slices of a ball, and not as something solid', () => {
    const { model, sculptor } = createSculptor();
    sculptor.addJelly(CENTRE, RADII, '#ffffff', 0.6, { minZ: 10 });

    expect(model.solids).toEqual([]);
    expect(model.glasses.map(({ minZ }) => minZ)).toEqual([10, 11, 12, 13]);
    expect(model.glasses.every(({ opacity, curve }) => opacity === 0.6 && curve?.centre === CENTRE)).toBe(true);
  });

  it('leaves out the parts of a ball that are cut off', () => {
    const { model, sculptor } = createSculptor();
    sculptor.addBall(CENTRE, RADII, '#ffffff', { minZ: 10, getLimits: (z) => (z < 12 ? { maxX: 0.5 } : null) });

    expect(model.solids.map(({ minZ }) => minZ)).toEqual([10, 11]);

    for (const { bottom } of model.solids) {
      expect(Math.max(...bottom.map(([x]) => x))).toBeCloseTo(0.5);
    }
  });
});

describe('turning parts', () => {
  it('only turns what is added inside it', () => {
    const { model, sculptor } = createSculptor();

    sculptor.turnParts(CENTRE, { forward: 90 }, () => {
      sculptor.addBox(0.4, 0.4, 0, 0.6, 0.6, 10, '#ffffff');
    });
    sculptor.addBox(0.4, 0.4, 0, 0.6, 0.6, 10, '#ffffff');

    expect([model.hulls.length, model.solids.length]).toEqual([1, 1]);

    // What hung below the point now sticks out in front of it.
    const corners = model.hulls[0].panels.flatMap((panel) => panel.corners);
    expect(Math.min(...corners.map(({ x }) => x))).toBeCloseTo(CENTRE.x);
  });

  it('keeps the precise shape of parts that are not turned', () => {
    const { model, sculptor } = createSculptor();
    sculptor.turnParts(CENTRE, { forward: 0 }, () => sculptor.addBox(0, 0, 0, 1, 1, 1, '#ffffff'));

    expect(model.solids).toHaveLength(1);
  });
});
