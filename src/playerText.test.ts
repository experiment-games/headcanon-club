import { describe, expect, it } from 'vitest';
import page from '../play/index.html?raw';
import { BOT_LINES, WELCOME_LINES } from './chat/botLines';
import { TOPICS } from './chat/phrases';
import { PHRASES } from './chat/suggest';
import { WARDROBE } from './clothing/wardrobe';
import { CATALOGUE } from './furniture/catalogue';
import { CATEGORIES } from './furniture/categories';
import { ACTIVITIES } from './play/activityList';
import { QUESTS } from './quests/questList';

/** Words about the controls or about how the game is made. See "Text for players" in CONVENTIONS.md. */
const TECHNICAL_WORDS =
  /\b(click\w*|tap|taps|tapped|tapping|tiles?|items?|modes?|markers?|rotat\w*|randomi[sz]\w*|isometric|panels?|buttons?|cursor|sprites?)\b/i;

const SOURCES = import.meta.glob<string>(['./ui/*.ts', './chat/chatBox.ts', './world/*.ts', '!./**/*.test.ts'], {
  query: '?raw',
  import: 'default',
  eager: true,
});

/** How many words a text on the screen can have. Someone who needs more can't see what to do. */
const MAXIMUM_WORDS = 4;

const BODY = page.slice(page.indexOf('<body>'));

function listAttributes(names: string): string[] {
  return [...BODY.matchAll(new RegExp(`\\b(?:${names})="([^"]*)"`, 'g'))].map(([, text]) => text);
}

/** What is on the screen in the page of the game. */
function listVisibleTexts(): string[] {
  const texts = BODY.replaceAll(/<[^>]*>/g, '\n').split('\n');

  return [...listAttributes('placeholder'), ...texts].map((text) => text.trim()).filter(Boolean);
}

/** Text in code starts with a capital letter, unlike ids and class names. */
function listSourceTexts(source: string): string[] {
  const code = source.replaceAll(/^\s*(?:\/\/|\/\*|\*).*$/gm, '');

  return [...code.matchAll(/(['`])([A-Z][^'`\n]*)\1/g)].map(([, , text]) => text);
}

const TEXTS: Record<string, string[]> = {
  'the page': [...listVisibleTexts(), ...listAttributes('title|aria-label')],
  'the code of the menus': Object.values(SOURCES).flatMap(listSourceTexts),
  'what bots say': [...WELCOME_LINES, ...Object.values(BOT_LINES).flat()],
  'the phrases': [...Object.values(TOPICS).map(({ title }) => title), ...[...PHRASES.values()].map(({ text }) => text)],
  'the activities': ACTIVITIES.flatMap(({ name, hint, countLabel }) => [name, hint ?? '', countLabel]),
  'the quests': QUESTS.flatMap(({ name, intro, steps }) => [
    name,
    intro,
    ...steps.flatMap(({ task, story, talk }) => [task, story, talk?.reply ?? '']),
  ]),
  'the furniture and clothing': [CATALOGUE, WARDROBE, CATEGORIES].flatMap((list) =>
    Object.values(list).map(({ name }) => name),
  ),
};

describe('text for players', () => {
  it.each(Object.entries(TEXTS))('has no technical words in %s', (_place, texts) => {
    expect(texts.length).toBeGreaterThan(0);
    expect(texts.filter((text) => TECHNICAL_WORDS.test(text))).toEqual([]);
  });

  it('is only a few words in the menus and in hints', () => {
    const tasks = QUESTS.flatMap(({ steps }) => steps.map(({ task }) => task));
    const texts = [...listVisibleTexts(), ...ACTIVITIES.flatMap(({ hint }) => hint ?? []), ...tasks];

    expect(texts.filter((text) => text.split(/\s+/).length > MAXIMUM_WORDS)).toEqual([]);
  });
});
