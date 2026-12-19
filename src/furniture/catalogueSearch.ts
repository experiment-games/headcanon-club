import { isWithinOneTypo, simplify } from '../text';

/** Something to find by its name or other words. */
interface SearchableItem {
  name: string;
  searchWords?: string;
}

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
function findItems<Item extends SearchableItem>(
  items: Item[],
  words: string[],
  getCategoryName: (item: Item) => string,
  matches: WordMatcher,
): Item[] {
  const isNamed = ({ name }: Item) => hasEveryWord(words, toWords(name), matches);

  const found = items.filter((item) =>
    hasEveryWord(words, toWords(`${item.name} ${getCategoryName(item)} ${item.searchWords ?? ''}`), matches),
  );

  return [...found.filter(isNamed), ...found.filter((item) => !isNamed(item))];
}

/** Finds the items that fit what was typed. Only looks for typos when nothing else fits. Without any words, returns everything. */
export function searchItems<Item extends SearchableItem>(
  items: Item[],
  text: string,
  getCategoryName: (item: Item) => string,
): Item[] {
  const words = toWords(text);

  if (!words.length) {
    return items;
  }

  const found = findItems(items, words, getCategoryName, isSameWord);

  return found.length ? found : findItems(items, words, getCategoryName, isSameWordWithTypo);
}
