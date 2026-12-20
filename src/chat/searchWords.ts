import { texts } from '../languages/texts';
import { simplify } from '../text';

const WORDS = texts.chat;

/** Splits words that are written as people do, into how the search sees them. */
function splitWords(text: string): string[] {
  return simplify(text).split(' ').filter(Boolean);
}

/** Words that say little about what someone means. */
export const FILLER_WORDS = new Set(splitWords(WORDS.fillers));

/** Words that a question starts with. */
export const QUESTION_WORDS = splitWords(WORDS.questions);

/** What a word can end with when there is more than one of something. */
export const PLURAL_ENDINGS = splitWords(WORDS.pluralEndings);

/**
 * Words that are treated as if something else was typed. This applies to searches and phrases alike.
 * Everything negative becomes "not", so that "i hate this song" never finds "I love this song!".
 */
export const ALIASES = new Map<string, string>([
  ...splitWords(WORDS.positive).map((word): [string, string] => [word, 'nice']),
  ...splitWords(WORDS.negative).map((word): [string, string] => [word, 'not nice']),
  ...splitWords(WORDS.negations).map((word): [string, string] => [word, 'not']),
  ...Object.entries(WORDS.shorthand).map(([word, meaning]): [string, string] => [simplify(word), simplify(meaning)]),
]);
