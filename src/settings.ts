import { setVolumes } from './sound';
import { chooseSnow, simplifySnowChoice, type SnowChoice } from './world/season';

// What players like, on this device: how loud it is, whether there is snow, and how much moves. What parents decide is in
// themeChoices.ts and playTime.ts instead.

const STORAGE_KEY = 'headcanon-club.settings.v1';

/** The highest volume. The lowest is 0, which is silent. */
export const LOUDEST = 4;

interface Settings {
  music: number;
  sounds: number;
  /** Whether less moves on the screen than usual. */
  isCalm: boolean;
  hasSnow: SnowChoice;
}

interface SettingsSave extends Settings {
  version: 1;
}

const FIRST_SETTINGS: Settings = { music: LOUDEST, sounds: LOUDEST, isCalm: false, hasSnow: null };

let settings = FIRST_SETTINGS;
let calmQuery: MediaQueryList | undefined;

export function getSettings(): Settings {
  return settings;
}

/** Ears hear small differences better when it is quiet, so the steps get larger. */
function getLoudness(volume: number): number {
  return (volume / LOUDEST) ** 2;
}

function use(newSettings: Settings): void {
  settings = { ...newSettings, hasSnow: simplifySnowChoice(newSettings.hasSnow) };
  chooseSnow(settings.hasSnow);
  setVolumes({ music: getLoudness(settings.music), sounds: getLoudness(settings.sounds) });
}

/** Changes a setting right away, and keeps it. */
export function changeSettings(change: Partial<Settings>): void {
  use({ ...settings, ...change });
  const save: SettingsSave = { version: 1, ...settings };

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Storage can be full or blocked. The settings then only count until the page closes.
  }
}

function restoreVolume(volume: unknown): number {
  return Number.isInteger(volume) && Number(volume) >= 0 && Number(volume) <= LOUDEST ? Number(volume) : LOUDEST;
}

/** Reads the settings, or starts with the usual ones. */
export function restoreSettings(): void {
  let save: SettingsSave | null = null;

  try {
    save = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as SettingsSave | null;
  } catch {
    // What was saved is damaged, or storage is blocked.
  }

  use(
    save?.version === 1
      ? {
          music: restoreVolume(save.music),
          sounds: restoreVolume(save.sounds),
          isCalm: save.isCalm === true,
          hasSnow: typeof save.hasSnow === 'boolean' ? save.hasSnow : null,
        }
      : FIRST_SETTINGS,
  );
}

/** Whether the device itself asks for less movement. It always gets it. */
export function isDeviceCalm(): boolean {
  calmQuery ??= matchMedia('(prefers-reduced-motion: reduce)');

  return calmQuery.matches;
}

/** Whether nothing should fly over the screen, slide or grow. */
export function isCalm(): boolean {
  return settings.isCalm || isDeviceCalm();
}
