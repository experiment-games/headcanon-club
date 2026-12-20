import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readLanguage, saveLanguage } from '../languages/choice';
import { restorePlayTime, savePlayTime } from '../playTime';
import { createSaveData, putBackCopy, readCopy, readSavedGame, restoreGame, saveGame } from '../save';
import { changeSettings, restoreSettings } from '../settings';
import { getCode, isLeftOut, leaveOutThemes, restoreChoices, saveChoices } from '../themeChoices';
import { THEMES } from '../themes';

// Each JSON file here is everything that a version of the game kept in the browser, by its key in localStorage. The game made
// them itself, and has to be able to read them forever. So never change one to make a test pass: change how the game reads it.

type OldSave = Record<string, object>;

const GAME_KEY = 'headcanon-club.room.v1';

const OLD_SAVES = Object.entries(import.meta.glob<OldSave>('./[0-9]*.json', { eager: true, import: 'default' }));

let items: Map<string, string>;

// A choice for snow is forgotten when it is winter already. It isn't winter anywhere in April.
vi.hoisted(() => vi.setSystemTime(new Date(2026, 3, 15)));

beforeEach(() => {
  items = new Map();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => items.set(key, value),
  });
});

afterEach(() => {
  leaveOutThemes([]);
  vi.unstubAllGlobals();
});

function readEverything(): void {
  restoreSettings();
  restoreChoices();
  restorePlayTime();
  restoreGame(readSavedGame());
}

function saveEverything(language: string): void {
  changeSettings({});
  saveChoices(
    THEMES.filter(isLeftOut).map(({ id }) => id),
    getCode(),
  );
  savePlayTime();
  saveGame();
  saveLanguage(language);
}

it('has old saves to look at', () => {
  expect(OLD_SAVES).not.toEqual([]);
});

describe.each(OLD_SAVES)('the saves of %s', (_file, oldSave) => {
  it('lose nothing when the game reads them and saves again', () => {
    items = new Map(Object.entries(oldSave).map(([key, save]) => [key, JSON.stringify(save)]));
    readEverything();
    const language = readLanguage();

    // Without the old ones, only what the game saves under the same keys is left to compare.
    items.clear();
    saveEverything(language!);

    const saved = Object.fromEntries([...items].map(([key, text]) => [key, JSON.parse(text)]));
    expect(saved).toMatchObject(oldSave);
  });

  it('can be put back from a file that a parent kept', () => {
    const copy = readCopy(JSON.stringify(oldSave[GAME_KEY]));
    restoreGame(null);

    expect(copy).not.toBeNull();
    expect(putBackCopy(copy!)).toBe(true);
    expect(createSaveData()).toMatchObject(oldSave[GAME_KEY]);
  });
});
