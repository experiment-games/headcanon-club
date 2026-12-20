import { ENGLISH_CODE, setLanguage, type Texts } from './texts';

// Which language the game is in: the one that the player picked, or else the first one of the device that there is. Every
// file next to this one is a language. English is always there, and of the others only the one that is needed gets loaded.

const STORAGE_KEY = 'headcanon-club.language.v1';

interface LanguageSave {
  version: 1;
  code: string;
}

type LanguageFiles = Record<string, () => Promise<Texts>>;

const FILES = Object.fromEntries(
  Object.entries(import.meta.glob<Texts>(['./*.json', '!./en.json'], { import: 'default' })).map(([path, load]) => [
    path.slice(path.lastIndexOf('/') + 1, -'.json'.length),
    load,
  ]),
) satisfies LanguageFiles;

/** The codes of all languages, such as "en". */
export const LANGUAGES = [ENGLISH_CODE, ...Object.keys(FILES)];

/** What a language calls itself, so that everyone can find their own. */
export function getLanguageName(code: string): string {
  const name = new Intl.DisplayNames([code], { type: 'language' }).of(code) ?? code;

  return name[0].toLocaleUpperCase(code) + name.slice(1);
}

/** Finds the first language that is there. Someone with "pt-BR" also gets "pt", and the other way around. */
export function findLanguage(wanted: readonly string[], available: readonly string[]): string {
  const getBase = (code: string) => code.toLowerCase().split('-')[0];

  for (const code of wanted) {
    const found =
      available.find((other) => other.toLowerCase() === code.toLowerCase()) ??
      available.find((other) => getBase(other) === getBase(code));

    if (found) {
      return found;
    }
  }

  return ENGLISH_CODE;
}

function readChosenLanguage(): string | null {
  try {
    const save = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as LanguageSave | null;

    return save?.version === 1 && LANGUAGES.includes(save.code) ? save.code : null;
  } catch {
    // What was saved is damaged, or storage is blocked.
    return null;
  }
}

/** Keeps the choice of a player. It counts from the next time that the game starts. Returns whether it worked. */
export function saveLanguage(code: string): boolean {
  const save: LanguageSave = { version: 1, code };

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));

    return true;
  } catch {
    // Storage can be full or blocked.
    return false;
  }
}

/** Gets the language ready. Nothing else of the game may load before this is done. */
export async function loadLanguage(): Promise<void> {
  const code = readChosenLanguage() ?? findLanguage(navigator.languages, LANGUAGES);

  if (code === ENGLISH_CODE) {
    return;
  }

  try {
    setLanguage(code, await FILES[code]());
  } catch {
    // The file can't be loaded. The game then is in English.
  }
}
