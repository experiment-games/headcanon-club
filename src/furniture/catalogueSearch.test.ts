import { describe, expect, it } from 'vitest';
import { CATALOGUE, isScenery } from './catalogue';
import { searchItems } from './catalogueSearch';
import { CATEGORIES } from './categories';

const items = Object.values(CATALOGUE).filter((item) => !isScenery(item));

function find(text: string) {
  return searchItems(items, text, ({ category }) => CATEGORIES[category].name);
}

function search(text: string): string[] {
  return find(text).map(({ id }) => id);
}

describe('searchItems', () => {
  it.each(['', '   ', '!?'])('shows everything for "%s"', (text) => {
    expect(find(text)).toEqual(items);
  });

  it.each([
    ['sof', 'sofa'],
    ['SOFA', 'sofa'],
    ['couch', 'sofa'],
    ['cafe table', 'table'],
    ['machine coffee', 'coffeeMachine'],
    ['bean bag', 'beanbag'],
    ['aquarium', 'tank'],
    ['rugs', 'rug'],
    ['jukebxo', 'jukebox'],
    ['pianno', 'piano'],
  ])('finds "%s"', (text, id) => {
    expect(search(text)[0]).toBe(id);
  });

  it('finds everything in a category by its name', () => {
    const seats = items.filter(({ category }) => category === 'seats').map(({ id }) => id);

    expect(search('seats')).toEqual(expect.arrayContaining(seats));
  });

  it('puts items with a matching name first', () => {
    expect(search('chair').slice(0, 2).toSorted()).toEqual(['armchair', 'chair']);
    expect(search('chair')).toContain('sofa');
  });

  it('only looks for typos when nothing else fits', () => {
    expect(search('lamp').toSorted()).toEqual(['blobLamp', 'lamp', 'lavaLamp', 'lightColumn', 'robotLamp']);
  });

  it.each(['xyzzy', 'sofa xyzzy', 'q'])('finds nothing for "%s"', (text) => {
    expect(search(text)).toEqual([]);
  });
});
