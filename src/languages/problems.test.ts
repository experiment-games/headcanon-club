import { describe, expect, it } from 'vitest';
import page from '../../play/index.html?raw';
import { MAXIMUM_NAME_LENGTH } from '../chat/names';
import { TOPICS } from '../chat/phrases';
import { WARDROBE } from '../clothing/wardrobe';
import { CATALOGUE } from '../furniture/catalogue';
import { PLACE_IDS } from '../world/places';
import { ROOM_SHAPES } from '../world/roomShapes';
import { fillFile } from './fillFile';
import { findTranslationProblems } from './problems';
import { ENGLISH, type Texts } from './texts';

const FILES = import.meta.glob<Texts>('./*.json', { import: 'default', eager: true });

const CODE = Object.values(
  import.meta.glob<string>(['../**/*.ts', '!../**/*.test.ts'], { query: '?raw', import: 'default', eager: true }),
).join('\n');

const PAGE_KEYS = [...page.matchAll(/\bdata-(?:text|title|label|placeholder)="([^"]*)"/g)].map(([, key]) => key);

it.each(Object.entries(FILES))('nothing is missing or wrong in %s', (_file, texts) => {
  expect(findTranslationProblems(texts, MAXIMUM_NAME_LENGTH)).toEqual([]);
});

describe('the keys of the texts', () => {
  it.each([
    ['furniture', Object.keys(CATALOGUE)],
    ['clothing', Object.keys(WARDROBE)],
    ['topics', Object.keys(TOPICS)],
    ['phrases', Object.values(TOPICS).flatMap(({ phrases }) => phrases.map(({ id }) => id))],
    ['places', [...PLACE_IDS]],
    ['roomShapes', Object.keys(ROOM_SHAPES)],
  ] as const)('are the ids of all %s', (group, ids) => {
    expect(Object.keys(ENGLISH[group]).sort()).toEqual([...ids].sort());
  });

  it('are all there for the page', () => {
    expect(PAGE_KEYS.length).toBeGreaterThan(0);
    expect(PAGE_KEYS.filter((key) => !(key in ENGLISH.menus))).toEqual([]);
  });

  it.each(['menus', 'parents'] as const)('are all used in %s', (group) => {
    const isUsed = (key: string) =>
      new RegExp(`texts\\.${group}\\.${key}\\b`).test(CODE) || (group === 'menus' && PAGE_KEYS.includes(key));

    expect(Object.keys(ENGLISH[group]).filter((key) => !isUsed(key))).toEqual([]);
  });
});

describe('the check of a translation', () => {
  it.each<[string, (texts: Texts) => void, string]>([
    ['a missing text', ({ furniture }) => (furniture.sofa.name = ''), 'furniture.sofa.name is missing'],
    ['an unknown text', ({ menus }) => Object.assign(menus, { spoon: 'Lepel' }), 'menus.spoon is not in the game'],
    [
      'a lost value',
      ({ menus }) => (menus.numberedRoom = 'Mijn kamer'),
      'menus.numberedRoom has other places for values than "My room {number}"',
    ],
    [
      'a question that became something else',
      ({ phrases }) => (phrases.really.text = 'Echt!'),
      'phrases.really is a question in only one language',
    ],
    [
      'a phrase that is there twice',
      ({ phrases }) => (phrases.bye.text = phrases.hi.text),
      'phrases.bye says the same as another phrase',
    ],
    ['missing words', ({ chat }) => (chat.fillers = ''), 'there are no words for "fillers"'],
    ['names that are too long', ({ names }) => (names.last = 'Zonnebloemenplukker'), 'names can become too long'],
  ])('finds %s', (_problem, damage, expected) => {
    const texts = structuredClone(ENGLISH);
    damage(texts);

    expect(findTranslationProblems(texts, MAXIMUM_NAME_LENGTH)).toEqual([expected]);
  });

  it('keeps what is translated when the file gets the same keys as the English one', () => {
    const texts = structuredClone(ENGLISH);
    Object.assign(texts.menus, { spoon: 'Lepel' });

    expect(fillFile(texts)).toEqual(ENGLISH);
    expect(fillFile({}).menus.start).toBe('');
  });
});
