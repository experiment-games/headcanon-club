import { describe, expect, it } from 'vitest';
import page from '../play/index.html?raw';
import { ENGLISH, type TextTree } from './languages/texts';
import { ACTIVITIES } from './play/activityList';
import { QUESTS } from './quests/questList';

/** Words about the controls or about how the game is made. See "Text for players" in DESIGN.md. */
const TECHNICAL_WORDS =
  /\b(click\w*|tap|taps|tapped|tapping|tiles?|items?|modes?|markers?|rotat\w*|randomi[sz]\w*|isometric|panels?|buttons?|cursor|sprites?)\b/i;

/** Players never see these, because they are only for searching. */
const SEARCH_KEYS = ['search', 'searchWords', 'chat'];

/** How many words a text on the screen can have. Someone who needs more can't see what to do. */
const MAXIMUM_WORDS = 4;

/** Leaves out the list of phrases, which has the names of guests. Those are the same in every language. */
const MENU_CODE = import.meta.glob<string>(
  ['./ui/*.ts', './chat/*.ts', './world/doors.ts', './world/roomNames.ts', '!./chat/phrases.ts', '!./**/*.test.ts'],
  { query: '?raw', import: 'default', eager: true },
);

/** Everything in the game, apart from lists with the names of guests. */
const ALL_CODE = import.meta.glob<string>(
  ['./**/*.ts', '!./editor/**', '!./world/characters.ts', '!./chat/phrases.ts', '!./**/*.test.ts'],
  { query: '?raw', import: 'default', eager: true },
);

const BODY = page.slice(page.indexOf('<body>'));

/** Names of keys and elements, which start with a capital letter too. */
const NOT_TEXT = ['ArrowDown', 'ArrowUp', 'Enter', 'Escape', 'INPUT', 'SELECT', 'Space', 'TEXTAREA'];

function listTexts(tree: TextTree): string[] {
  return typeof tree === 'string'
    ? [tree]
    : Object.entries(tree).flatMap(([key, part]) => (SEARCH_KEYS.includes(key) ? [] : listTexts(part)));
}

/** Text in code starts with a capital letter, unlike ids and class names. Leaves out keys of one letter. */
function listTextsInCode(source: string): string[] {
  const code = source.replaceAll(/^\s*(?:\/\/|\/\*|\*).*$/gm, '').replaceAll(/new Error\(.*$/gm, '');

  return [...code.matchAll(/(['"`])([A-Z][^'"`\n]+)\1/g)].map(([, , text]) => text);
}

describe('text for players', () => {
  it.each(Object.entries(ENGLISH as unknown as Record<string, TextTree>).filter(([group]) => group !== 'chat'))(
    'has no technical words in %s',
    (_group, tree) => {
      expect(listTexts(tree).filter((text) => TECHNICAL_WORDS.test(text))).toEqual([]);
    },
  );

  it('is only a few words in the menus and in hints', () => {
    const visibleKeys = [...BODY.matchAll(/\bdata-(?:text|placeholder)="([^"]*)"/g)].map(([, key]) => key);
    const menus: Record<string, string> = ENGLISH.menus;
    const tasks = QUESTS.flatMap(({ steps }) => steps.map(({ task }) => task));
    const texts = [...visibleKeys.map((key) => menus[key]), ...ACTIVITIES.flatMap(({ hint }) => hint ?? []), ...tasks];

    expect(texts.filter((text) => text.split(/\s+/).length > MAXIMUM_WORDS)).toEqual([]);
  });

  it('has no exclamation marks in hints and the steps of quests', () => {
    const tasks = QUESTS.flatMap(({ steps }) => steps.map(({ task }) => task));
    const texts = [...ACTIVITIES.flatMap(({ hint }) => hint ?? []), ...tasks];

    expect(texts.filter((text) => text.includes('!'))).toEqual([]);
  });

  it.each(Object.entries(MENU_CODE))('is in the files of the languages, and not in %s', (_file, source) => {
    expect(listTextsInCode(source).filter((text) => !NOT_TEXT.includes(text))).toEqual([]);
  });

  it('is not in what something is called in any other code', () => {
    const texts = Object.entries(ALL_CODE).flatMap(([file, source]) =>
      [...source.matchAll(/\b(?:name|\w*[lL]abel|title|hint|description|intro|task|story): ['"`][A-Z].*/g)].map(
        ([text]) => `${file}: ${text}`,
      ),
    );

    expect(texts).toEqual([]);
  });

  it('is not in the page', () => {
    expect(BODY.match(/\s(?:title|aria-label|placeholder)="/g)).toBeNull();
    expect(BODY.replaceAll(/<[^>]*>/g, '').trim()).toBe('');
  });
});
