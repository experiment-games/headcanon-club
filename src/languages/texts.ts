import english from './en.json';

// Every text for players, by a key that is the same in every language. The files next to this one have the texts, one for
// each language, and all of them look like en.json. See "Languages" in CONTRIBUTING.md.

/**
 * The words that searching in the chat needs to know about a language, with spaces in between. In all of them, "nice" stands
 * for everything positive and "not" for everything negative, whatever the language is.
 */
export interface ChatWords {
  /** Words that say little about what someone means. */
  fillers: string;
  positive: string;
  negative: string;
  negations: string;
  /** Words that a question starts with. */
  questions: string;
  /** What a word can end with when there is more than one of something. The longest go first. */
  pluralEndings: string;
  /** Other ways to write something, with the words that are meant. */
  shorthand: Record<string, string>;
}

export type Texts = Omit<typeof english, 'chat'> & { chat: ChatWords };

/** A text, or a list or group of them. */
export type TextTree = string | TextTree[] | { [key: string]: TextTree };

/** The language that the game is made in. It has every text, so it is there for what others don't have yet. */
export const ENGLISH: Texts = english;
export const ENGLISH_CODE = 'en';

/** The texts in the language of the player. */
export let texts: Texts = ENGLISH;

let language = ENGLISH_CODE;

/** Where a translation lets a long word go on at the next line, such as "Reparatur|laden". It only shows up there. */
const BREAK_MARK = '|';
const SOFT_HYPHEN = '\u00ad';

function isGroup(tree: TextTree | undefined): tree is Record<string, TextTree> {
  return typeof tree === 'object' && !Array.isArray(tree);
}

/** Goes through a group of texts in English, with those of another language next to it. Everything missing stays English. */
function complete(source: TextTree, translated: TextTree | undefined): TextTree {
  if (Array.isArray(source)) {
    return source.map((part, i) => complete(part, Array.isArray(translated) ? translated[i] : undefined));
  }

  if (isGroup(source)) {
    const group = isGroup(translated) ? translated : {};

    return Object.fromEntries(Object.entries(source).map(([key, part]) => [key, complete(part, group[key])]));
  }

  return typeof translated === 'string' && translated ? translated.replaceAll(BREAK_MARK, SOFT_HYPHEN) : source;
}

/** Chooses the language. It has to happen before the rest of the game loads, because many lists are only made once. */
export function setLanguage(code: string, translation: Texts): void {
  language = code;

  // How children type differs too much for English words in between.
  texts = {
    ...(complete(ENGLISH as unknown as TextTree, translation as unknown as TextTree) as unknown as Texts),
    chat: translation.chat,
  };
}

/** The code of the language that the game is in, such as "en". */
export function getLanguage(): string {
  return language;
}

/** Puts values in the places between braces, so that every language can have them in its own order. */
export function fillIn(text: string, values: Record<string, string | number>): string {
  return text.replaceAll(/\{(\w+)\}/g, (place, name: string) => String(values[name] ?? place));
}
