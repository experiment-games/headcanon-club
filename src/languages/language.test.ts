import { afterEach, describe, expect, it, vi } from 'vitest';
import { saveLanguage } from './choice';
import { findLanguage, getLanguageName, LANGUAGES, loadLanguage } from './language';
import { ENGLISH, getLanguage, texts } from './texts';

afterEach(() => vi.unstubAllGlobals());

describe('the language of a player', () => {
  it.each([
    [['nl-BE', 'en'], 'nl'],
    [['pt-PT'], 'pt-BR'],
    [['fr', 'de'], 'de'],
    [['DE'], 'de'],
    [['en-GB', 'de'], 'en'],
    [['ja'], 'en'],
    [[], 'en'],
  ])('is found for a device with %j', (wanted, expected) => {
    expect(findLanguage(wanted, ['en', 'nl', 'de', 'pt-BR'])).toBe(expected);
  });

  it('is written in that language itself', () => {
    expect(['en', 'nl', 'de', 'es', 'pt'].map(getLanguageName)).toEqual([
      'English',
      'Nederlands',
      'Deutsch',
      'Español',
      'Português',
    ]);
  });

  it('is English for a choice that no longer exists', async () => {
    const items = new Map<string, string>();
    vi.stubGlobal('navigator', { languages: [] });
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => items.set(key, value),
    });

    expect(LANGUAGES).toContain('en');
    expect(saveLanguage('xx')).toBe(true);
    await loadLanguage();
    expect(getLanguage()).toBe('en');
    expect(texts).toBe(ENGLISH);
  });
});
