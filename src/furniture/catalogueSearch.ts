import { isWithinOneTypo, simplify } from '../text';
import { CATEGORIES } from './categories';
import type { FurnitureDefinition } from './definition';

type WordMatcher = (word: string, candidate: string) => boolean;

/** Shorter words only match the start of another word, and can't have typos. */
const MINIMUM_PART_LENGTH = 3;
const MINIMUM_TYPO_LENGTH = 4;

function toWords(text: string): string[] {
  return simplify(text).split(' ').filter(Boolean);
}

function isSameWord(word: string, candidate: string): boolean {
  return (
    candidate.startsWith(word) ||
    word === `${candidate}s` ||
    (word.length >= MINIMUM_PART_LENGTH && candidate.includes(word))
  );
}

function isSameWordWithTypo(word: string, candidate: string): boolean {
  const isLongEnough = word.length >= MINIMUM_TYPO_LENGTH && candidate.length >= MINIMUM_TYPO_LENGTH;

  return isSameWord(word, candidate) || (isLongEnough && isWithinOneTypo(word, candidate));
}

function hasEveryWord(words: string[], candidates: string[], matches: WordMatcher): boolean {
  return words.every((word) => candidates.some((candidate) => matches(word, candidate)));
}

/** Finds the items that have every word in their name, category or other search words. Those with a matching name go first. */
function findItems(items: FurnitureDefinition[], words: string[], matches: WordMatcher): FurnitureDefinition[] {
  const isNamed = ({ name }: FurnitureDefinition) => hasEveryWord(words, toWords(name), matches);

  const found = items.filter(({ name, category, searchWords = '' }) =>
    hasEveryWord(words, toWords(`${name} ${CATEGORIES[category].name} ${searchWords}`), matches),
  );

  return [...found.filter(isNamed), ...found.filter((item) => !isNamed(item))];
}

/** Finds the items that fit what was typed. Only looks for typos when nothing else fits. Without any words, returns everything. */
export function searchItems(items: FurnitureDefinition[], text: string): FurnitureDefinition[] {
  const words = toWords(text);

  if (!words.length) {
    return items;
  }

  const found = findItems(items, words, isSameWord);

  return found.length ? found : findItems(items, words, isSameWordWithTypo);
}
