import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Texts } from './texts';

const FILES = import.meta.glob<Texts>(['./*.json', '!./en.json'], { import: 'default', eager: true });

/** Loads what searches and makes names, as it is in a language. */
async function loadGame(code: string, texts: Texts) {
  vi.resetModules();
  const { setLanguage } = await import('./texts');
  setLanguage(code, texts);

  return {
    ...(await import('../chat/suggest')),
    ...(await import('../chat/names')),
    ...(await import('../play/activityList')),
    ...(await import('../world/publicRooms')),
  };
}

describe.each(Object.entries(FILES))('the game with %s', (file, texts) => {
  let game: Awaited<ReturnType<typeof loadGame>>;

  beforeAll(async () => {
    game = await loadGame(file.slice('./'.length, -'.json'.length), texts);
  });

  afterAll(() => vi.resetModules());

  it('finds every phrase by its own text', () => {
    const phrases = [...game.PHRASES.values()];
    const lost = phrases.filter(({ id, text }) => game.suggestPhrases(text)[0]?.id !== id);

    expect(lost.map(({ id, text }) => `${id}: ${text}`)).toEqual([]);
  });

  it('has something to say about every activity and place', () => {
    const names = [...game.ACTIVITIES, ...game.PUBLIC_ROOMS].map(({ name }) => name);

    expect(names.filter((name) => !game.suggestPhrases(name).length)).toEqual([]);
  });

  it.each(['FIRST_NAMES', 'LAST_NAMES'] as const)('has single words without duplicates in %s', (list) => {
    const names = game[list];

    expect(names.filter((name) => !/^\p{Lu}\p{Ll}+$/u.test(name))).toEqual([]);
    expect(names.filter((name, i) => names.indexOf(name) !== i)).toEqual([]);
  });
});
