// The language that someone picked, in the settings of the game or on the website. It is apart from language.ts, because
// the website doesn't need the texts of the game.

const STORAGE_KEY = 'headcanon-club.language.v1';

interface LanguageSave {
  version: 1;
  code: string;
}

/** The code of the language, such as "nl". Null for someone who never picked one. */
export function readLanguage(): string | null {
  try {
    const save = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as LanguageSave | null;

    return save?.version === 1 && typeof save.code === 'string' ? save.code : null;
  } catch {
    // What was saved is damaged, or storage is blocked.
    return null;
  }
}

/** Keeps the choice. It counts from the next time that the game starts. Returns whether it worked. */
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
