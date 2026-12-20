import { ENGLISH, type Texts, type TextTree } from './texts';

/** Keeps what is translated, adds an empty text for what isn't, and leaves out what is no longer in the game. */
export function fillTree(source: TextTree, old: TextTree | undefined): TextTree {
  if (typeof source === 'string') {
    return typeof old === 'string' ? old : '';
  }

  if (Array.isArray(source)) {
    return source.map((part, i) => fillTree(part, Array.isArray(old) ? old[i] : undefined));
  }

  const group = typeof old === 'object' && !Array.isArray(old) ? old : {};

  return Object.fromEntries(Object.entries(source).map(([key, part]) => [key, fillTree(part, group[key])]));
}

/** Makes the file of a language complete. The game shows an empty text in English. */
export function fillFile(old: Partial<Texts>): Texts {
  const filled = fillTree(ENGLISH as unknown as TextTree, old as unknown as TextTree) as unknown as Texts;

  return { ...filled, chat: { ...filled.chat, shorthand: old.chat?.shorthand ?? {} } };
}
