/** Turns text into lower case, without accents and punctuation. Letters that are two in one become both, and
 * the places where a long word may break are gone. */
export function simplify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f'’]/g, '')
    .replaceAll('\u00ad', '')
    .replaceAll('ß', 'ss')
    .replaceAll('œ', 'oe')
    .replaceAll('æ', 'ae')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Takes extra spaces out of a name that a player wrote, and makes it fit. */
export function tidyName(text: string, maximumLength: number): string {
  return text.replaceAll(/\s+/g, ' ').trim().slice(0, maximumLength).trim();
}

/** Whether two words differ by at most one missing, extra, wrong or swapped letter. */
export function isWithinOneTypo(word: string, other: string): boolean {
  let start = 0;

  while (start < word.length && word[start] === other[start]) {
    start++;
  }

  const wordRest = word.slice(start);
  const otherRest = other.slice(start);
  const hasWrongLetter = wordRest.slice(1) === otherRest.slice(1);
  const hasMissingLetter = wordRest === otherRest.slice(1);
  const hasExtraLetter = wordRest.slice(1) === otherRest;
  const hasSwappedLetters =
    wordRest[0] === otherRest[1] && wordRest[1] === otherRest[0] && wordRest.slice(2) === otherRest.slice(2);

  return hasWrongLetter || hasMissingLetter || hasExtraLetter || hasSwappedLetters;
}
