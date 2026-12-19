import { describe, expect, it } from 'vitest';
import { CATALOGUE } from './catalogue';
import { CATEGORIES, CATEGORY_IDS } from './categories';
import type { ShapeBuilder } from './definition';
import { getInitialState, getVariant, isValidState } from './states';

/** Counts how many parts an item adds, and checks that none of its boxes and cylinders is inside out. */
function createPartCounter(): { shapes: ShapeBuilder; getCount: () => number } {
  let count = 0;

  const addPart = () => {
    count++;
  };

  const addBox = (minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number) => {
    expect([maxX > minX, maxY > minY, maxZ > minZ]).toEqual([true, true, true]);
    addPart();
  };

  return {
    shapes: {
      startShape() {},
      turnParts: (_pivot, _turn, addParts) => addParts(),
      shakeOffSnow: (addParts) => addParts(),
      addBox,
      addHollowBox: addBox,
      addGlass: addBox,
      addCylinder(_x, _y, radius, minZ, maxZ, _colour, { taper = 0, bevel = 0 } = {}) {
        expect([radius > 0, radius - taper - bevel > 0, maxZ > minZ]).toEqual([true, true, true]);
        addPart();
      },
      addPrism: addPart,
      addBall: addPart,
      addLeaf: addPart,
      addMark: addPart,
    },
    getCount: () => count,
  };
}

const items = Object.values(CATALOGUE);

describe('the catalogue', () => {
  it('has an item for every file, with the file name as its id', () => {
    expect(CATALOGUE.sofa).toMatchObject({ id: 'sofa', name: 'Sofa' });
    expect(CATALOGUE['tank.test']).toBeUndefined();
  });

  it('gives every item another name', () => {
    expect(new Set(items.map(({ name }) => name)).size).toBe(items.length);
  });

  it('is sorted by category', () => {
    const categoryIndexes = items.map(({ category }) => CATEGORY_IDS.indexOf(category));

    expect(categoryIndexes).toEqual(categoryIndexes.toSorted((first, second) => first - second));
  });

  it.each(CATEGORY_IDS)('has a free item for the picture of the category %s', (category) => {
    const item = CATALOGUE[CATEGORIES[category].picture];

    expect(item.category).toBe(category);
    expect(item.unlockPrice).toBeUndefined();
  });
});

describe.each(items)('$name', (item) => {
  it('is complete', () => {
    expect(item.name).toBeTruthy();
    expect(CATEGORY_IDS).toContain(item.category);
    expect(item.depth).toBeGreaterThan(0);
    expect(isValidState(item, getInitialState(item))).toBe(true);
    expect(item.seatHeight !== undefined).toBe(item.seats !== undefined);
  });

  it('can be built in every state and frame', () => {
    if (item.isFlat || item.isOnWall) {
      return;
    }

    for (let state = 0; state < (item.stateCount ?? 1); state++) {
      for (const musicOn of [false, true]) {
        for (let frame = 0; frame < (item.frameCount ?? 1); frame++) {
          const { shapes, getCount } = createPartCounter();
          const surroundings = { musicOn, beat: 0, isDark: musicOn, hasSnow: musicOn, now: 0 };
          item.build(shapes, getVariant(item, state, surroundings), frame);

          expect(getCount()).toBeGreaterThan(0);
        }
      }
    }
  });
});
