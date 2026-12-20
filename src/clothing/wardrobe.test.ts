import { describe, expect, it } from 'vitest';
import { buildAvatar } from '../avatar/avatarParts';
import { BODY_SHAPES } from '../avatar/bodyShapes';
import { AVATAR_SIZE } from '../avatar/avatarSprites';
import { STANDING_STILL } from '../avatar/posture';
import { TILE_HALF_WIDTH } from '../config';
import { createSculptor } from '../drawing/solids';
import {
  CLOTHING_COLOURS,
  CLOTHING_SLOTS,
  createRandomClothes,
  type Garment,
  GARMENT_PRICE,
  type GarmentId,
  isRequiredSlot,
  listGarments,
  REQUIRED_SLOTS,
  restoreClothes,
  WARDROBE,
  wear,
} from './wardrobe';

const RED = '#ee5a5a';
const garments = Object.values(WARDROBE);

function isFree({ unlockPrice }: Garment): boolean {
  return unlockPrice === undefined;
}

describe('the wardrobe', () => {
  it('gives every garment another id and name', () => {
    expect(garments).toHaveLength(CLOTHING_SLOTS.flatMap(listGarments).length);
    expect(new Set(garments.map(({ name }) => name)).size).toBe(garments.length);
  });

  it.each(CLOTHING_SLOTS)('has several free garments for the slot %s', (slot) => {
    const free = listGarments(slot).filter(isFree);

    expect(free.length).toBeGreaterThanOrEqual(2);
    expect(free.length).toBeGreaterThanOrEqual(listGarments(slot).length / 2);
  });

  it.each(CLOTHING_SLOTS)('has enough to start with for the slot %s', (slot) => {
    const fromTheStart = listGarments(slot).filter((garment) => isFree(garment) && !garment.foundAt);

    expect(fromTheStart.length).toBeGreaterThanOrEqual(3);
  });

  it('has one price for everything that is not free', () => {
    const prices = garments.filter((garment) => !isFree(garment)).map(({ unlockPrice }) => unlockPrice);

    expect(new Set(prices)).toEqual(new Set([GARMENT_PRICE]));
  });

  it('starts every garment in a colour that players can pick', () => {
    const colours = CLOTHING_COLOURS.map(({ colour }) => colour);

    expect(garments.filter(({ firstColour }) => !colours.includes(firstColour))).toEqual([]);
    expect(garments.filter(({ firstTrim }) => firstTrim && !colours.includes(firstTrim))).toEqual([]);
  });

  it('gives every colour another name', () => {
    expect(new Set(CLOTHING_COLOURS.map(({ name }) => name)).size).toBe(CLOTHING_COLOURS.length);
    expect(new Set(CLOTHING_COLOURS.map(({ colour }) => colour)).size).toBe(CLOTHING_COLOURS.length);
  });
});

describe.each(garments)('$name', ({ id }) => {
  function build(clothes: ReturnType<typeof wear>, isSeated: boolean, body = 0) {
    const { model, sculptor } = createSculptor();
    const look = { body, skin: '#c98d63', hair: '#2b2238', style: 3, clothes };
    buildAvatar(sculptor, look, 1, { ...STANDING_STILL, isSeated });

    return model;
  }

  it.each([false, true])('can be worn by someone who is seated: %s', (isSeated) => {
    const model = build(wear({ [id as GarmentId]: RED }), isSeated);

    expect(model).not.toEqual(build(wear({}), isSeated));
  });

  it.each([...BODY_SHAPES.keys()])('fits in the sprite of an avatar with body %i', (body) => {
    const { solids, hulls } = build(wear({ [id as GarmentId]: RED }), false, body);

    const heights = [
      ...solids.map(({ maxZ }) => maxZ),
      ...hulls.flatMap(({ panels }) => panels.flatMap(({ corners }) => corners.map(({ z }) => z))),
    ];

    const distances = [
      ...solids.flatMap(({ bottom, top }) => [...bottom, ...top]),
      ...hulls.flatMap(({ panels }) => panels.flatMap(({ corners }) => corners.map(({ x, y }) => [x, y]))),
    ].map(([x, y]) => Math.hypot(x - 0.5, y - 0.5));

    // A tile from corner to corner is twice TILE_HALF_WIDTH.
    expect(Math.max(...distances) * TILE_HALF_WIDTH * Math.SQRT2).toBeLessThanOrEqual(AVATAR_SIZE.width / 2 - 1);

    // One pixel for the outline, and one for breathing in
    expect(Math.max(...heights)).toBeLessThanOrEqual(AVATAR_SIZE.feetY - 2);
  });
});

describe('restoreClothes', () => {
  const clothes = wear({ hoodie: RED, wizardHat: RED });

  it('keeps what exists and is available', () => {
    expect(restoreClothes(clothes, () => true)).toEqual(clothes);
  });

  it('keeps the colour of the edges', () => {
    const robe = wear({ robe: [RED, '#ffc94d'] });

    expect(restoreClothes(robe, () => true).top).toEqual({ id: 'robe', colour: RED, trim: '#ffc94d' });
  });

  it('replaces what is not available', () => {
    expect(restoreClothes(clothes, isFree)).toEqual(wear({ hoodie: RED }));
  });

  it.each([
    { id: 'crown', colour: RED },
    { id: 'trousers', colour: RED },
    { id: 'hoodie', colour: '#061234' },
    { id: 'robe', colour: RED, trim: '#061234' },
    { id: 'robe', colour: RED },
    { id: 'toString', colour: RED },
    null,
    undefined,
  ])('does not use %j as a top', (top) => {
    expect(restoreClothes({ ...clothes, top } as never, () => true).top).toEqual(wear({}).top);
  });
});

describe('createRandomClothes', () => {
  it('only picks what is available, for every slot that cannot be empty', () => {
    for (let i = 0; i < 100; i++) {
      const clothes = createRandomClothes(isFree);

      expect(REQUIRED_SLOTS.every((slot) => clothes[slot])).toBe(true);
      expect(restoreClothes(clothes, isFree)).toEqual(clothes);
    }
  });

  it('dresses guests in everything', () => {
    const worn = Array.from({ length: 2000 }, () => Object.values(createRandomClothes()).map(({ id }) => id)).flat();

    expect(new Set(worn).size).toBe(garments.length);
  });
});

describe('slots', () => {
  it('can be empty, except for a top, bottoms and shoes', () => {
    expect(CLOTHING_SLOTS.filter((slot) => !isRequiredSlot(slot))).toEqual(['hat', 'face', 'extra']);
  });
});
