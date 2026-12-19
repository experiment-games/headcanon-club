import { beforeEach, describe, expect, it } from 'vitest';
import { WARDROBE, wear } from '../clothing/wardrobe';
import type { Look } from '../types';
import { earnCoin, getUnlockPrice, restoreWallet, unlock } from '../unlocks';
import { LOOK_PARTS, type LookPartId, putOn } from './lookParts';

const look: Look = { body: 0, skin: '#c98d63', hair: '#2b2238', style: 0, clothes: wear({}) };

function getPart(id: LookPartId) {
  return LOOK_PARTS.find((part) => part.id === id)!;
}

function listNames(id: LookPartId): string[] {
  return getPart(id)
    .listOptions()
    .map(({ name }) => name);
}

beforeEach(() => restoreWallet());

describe('the parts of a look', () => {
  it('only have clothing that is unlocked', () => {
    const { wizardHat } = WARDROBE;
    expect(listNames('hat')).not.toContain(wizardHat.name);

    for (let i = 0; i < getUnlockPrice(wizardHat); i++) {
      earnCoin();
    }

    unlock(wizardHat);
    expect(listNames('hat')).toContain(wizardHat.name);
  });

  it('can be empty, unless everyone wears something there', () => {
    expect(LOOK_PARTS.filter(({ id }) => listNames(id).includes('None')).map(({ id }) => id)).toEqual([
      'hat',
      'face',
      'extra',
    ]);
  });

  it.each(LOOK_PARTS)('$id: marks an option as chosen once it is applied, and leaves the old look alone', (part) => {
    const before = structuredClone(look);

    for (const option of part.listOptions()) {
      expect(option.isChosen(option.apply(look))).toBe(true);
    }

    expect(look).toEqual(before);
  });

  it.each(LOOK_PARTS)('$id: changes colour', (part) => {
    const [firstOption, secondOption = firstOption] = part.listOptions();
    const filledLook = secondOption ? secondOption.apply(look) : look;

    for (const { colour } of part.colours) {
      expect(part.getColour(part.setColour(filledLook, colour))).toBe(colour);
    }
  });

  it('only have a number as the name of a body shape', () => {
    expect(listNames('body')).toEqual(['Shape 1', 'Shape 2', 'Shape 3', 'Shape 4']);
  });

  it('have no colour while they are empty', () => {
    const hat = getPart('hat');

    expect(hat.getColour(look)).toBeUndefined();
    expect(hat.setColour(look, '#ee5a5a')).toEqual(look);
  });
});

describe('edges', () => {
  const top = getPart('top');

  it('have a colour of their own, for clothing that has them', () => {
    const inRobe = putOn(look, WARDROBE.robe);

    expect(top.getTrim!(inRobe)).toBe(WARDROBE.robe.firstTrim);
    expect(top.getTrim!(top.setTrim!(inRobe, '#4fd1b8'))).toBe('#4fd1b8');
    expect(top.getColour(top.setTrim!(inRobe, '#4fd1b8'))).toBe(top.getColour(inRobe));
  });

  it('are gone with the clothing that had them', () => {
    const { clothes } = putOn(putOn(look, WARDROBE.robe), WARDROBE.hoodie);

    expect(clothes.top).toEqual({ id: 'hoodie', colour: look.clothes.top.colour });
    expect(top.setTrim!(look, '#4fd1b8')).toEqual(look);
  });
});

describe('putOn', () => {
  it('keeps the colour of what it replaces', () => {
    const { clothes } = putOn({ ...look, clothes: wear({ cap: '#6cc873' }) }, WARDROBE.beanie);

    expect(clothes.hat).toEqual({ id: 'beanie', colour: '#6cc873' });
  });
});
