import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { changeSettings, getSettings, isCalm, LOUDEST, restoreSettings } from './settings';
import { setVolumes } from './sound';
import { season } from './world/season';

vi.mock('./sound', () => ({ setVolumes: vi.fn() }));

const FIRST_SETTINGS = { music: LOUDEST, sounds: LOUDEST, isCalm: false, hasSnow: null };
const IS_WINTER_OUTSIDE = season.isWinter;

let items: Map<string, string>;

beforeEach(() => {
  items = new Map();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => items.set(key, value),
  });
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  restoreSettings();
});

afterEach(() => vi.unstubAllGlobals());

describe('the settings', () => {
  it('are still there the next time', () => {
    changeSettings({ music: 0 });
    changeSettings({ isCalm: true });
    const changed = getSettings();
    restoreSettings();

    expect(getSettings()).toEqual(changed);
    expect(getSettings()).toEqual({ music: 0, sounds: LOUDEST, isCalm: true, hasSnow: null });
    expect(isCalm()).toBe(true);
  });

  it('remember snow for as long as it is another season', () => {
    changeSettings({ hasSnow: !IS_WINTER_OUTSIDE });
    restoreSettings();
    expect(season.isWinter).toBe(!IS_WINTER_OUTSIDE);

    changeSettings({ hasSnow: IS_WINTER_OUTSIDE });
    expect(season.isWinter).toBe(IS_WINTER_OUTSIDE);
    expect(getSettings().hasSnow).toBeNull();
  });

  it('change the music without the other sounds', () => {
    changeSettings({ music: 0 });
    expect(setVolumes).toHaveBeenLastCalledWith({ music: 0, sounds: 1 });

    changeSettings({ music: LOUDEST, sounds: 1 });
    expect(vi.mocked(setVolumes).mock.lastCall?.[0].music).toBe(1);
    expect(vi.mocked(setVolumes).mock.lastCall?.[0].sounds).toBeGreaterThan(0);
    expect(vi.mocked(setVolumes).mock.lastCall?.[0].sounds).toBeLessThan(0.25);
  });

  it.each(['nonsense', '5', '{"version":1}', '{"version":1,"music":99,"sounds":"loud","isCalm":"yes","hasSnow":3}'])(
    'are the usual ones when what was saved is damaged: %s',
    (text) => {
      changeSettings({ music: 1, isCalm: true });
      const [key] = items.keys();
      items.set(key, text);
      restoreSettings();

      expect(getSettings()).toEqual(FIRST_SETTINGS);
    },
  );
});
