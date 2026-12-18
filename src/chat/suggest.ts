import { TOPICS } from './phrases';
import { ALIASES, FILLER_WORDS, OFF_TOPIC_COMBINATIONS, OFF_TOPIC_WORDS } from './searchWords';

export interface Phrase {
  id: string;
  topic: string;
  text: string;
  /** Used to recognise the phrase when it is typed in full. */
  simplifiedText: string;
  textWords: Set<string>;
  extraWords: Set<string>;
}

interface Search {
  words: string[];
  simplifiedText: string;
  isQuestion: boolean;
  /** Whether the last word may still be missing letters. */
  isTyping: boolean;
}

/** How much of a search a phrase has to cover. */
const MINIMUM_COVERAGE = 0.6;

const QUESTION_WORDS = ['do', 'are', 'is', 'can', 'want', 'how', 'what', 'who', 'should'];

/** Turns text into lower case, without accents and punctuation. */
export function simplify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f'’]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function removePlural(word: string): string {
  return word.length > 3 && !FILLER_WORDS.has(word) ? word.replace(/([^s])s$/, '$1') : word;
}

function toSearchWords(text: string): string[] {
  return simplify(text)
    .split(' ')
    .filter(Boolean)
    .flatMap((word) => (ALIASES.get(word) ?? word).split(' '))
    .map(removePlural);
}

export const PHRASES = new Map<string, Phrase>();

for (const [topic, { phrases }] of Object.entries(TOPICS)) {
  for (const { id, text, search = '' } of phrases) {
    PHRASES.set(id, {
      id,
      topic,
      text,
      simplifiedText: simplify(text),
      textWords: new Set(toSearchWords(text)),
      extraWords: new Set(toSearchWords(search)),
    });
  }
}

const VOCABULARY = new Set([...PHRASES.values()].flatMap((phrase) => [...phrase.textWords, ...phrase.extraWords]));

/** Turns "heyyyy" into "hey" and "coool" into "cool". */
function shortenStretchedWord(word: string): string {
  const stretchedLetters = /(.)\1{2,}/g;
  const withDoubleLetters = word.replace(stretchedLetters, '$1$1');
  const isKnown = ALIASES.has(withDoubleLetters) || VOCABULARY.has(removePlural(withDoubleLetters));

  return isKnown ? withDoubleLetters : word.replace(stretchedLetters, '$1');
}

/** Whether two words differ by at most one missing, extra, wrong or swapped letter. */
function isWithinOneTypo(word: string, other: string): boolean {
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

/** How much a word says about what someone means. */
function getWordWeight(word: string): number {
  if (FILLER_WORDS.has(word)) {
    return 0.15;
  }

  return word === 'nice' ? 0.6 : 1;
}

function sumWeights(words: Iterable<string>): number {
  return [...words].reduce((sum, word) => sum + getWordWeight(word), 0);
}

/** How well a word matches any of the candidates, from 0 to 1. */
function matchWord(word: string, candidates: Set<string>, isUnfinished: boolean): number {
  const others = [...candidates];

  if (candidates.has(word)) {
    return 1;
  }

  if (isUnfinished && word.length > 1 && others.some((other) => other.startsWith(word))) {
    return 0.8;
  }

  if (word.length > 4 && others.some((other) => other.length > 4 && isWithinOneTypo(word, other))) {
    return 0.7;
  }

  return 0;
}

/** Scores how well a phrase fits a search. Returns null if it doesn't cover enough of it. */
function scorePhrase(phrase: Phrase, search: Search): number | null {
  const foundTextWords = new Set<string>();
  let matchedWeight = 0;
  let searchWeight = 0;

  search.words.forEach((word, i) => {
    const isUnfinished = search.isTyping && i === search.words.length - 1;
    const match = Math.max(
      matchWord(word, phrase.textWords, isUnfinished),
      matchWord(word, phrase.extraWords, isUnfinished) * 0.85,
    );
    const isBarelyTyped = match === 0 && isUnfinished && word.length < 3;
    matchedWeight += match * getWordWeight(word);
    searchWeight += isBarelyTyped ? 0.15 : getWordWeight(word);

    for (const textWord of phrase.textWords) {
      if (textWord === word || (isUnfinished && textWord.startsWith(word))) {
        foundTextWords.add(textWord);
      }
    }
  });

  const searchCoverage = matchedWeight / searchWeight;

  if (searchCoverage < MINIMUM_COVERAGE) {
    return null;
  }

  const phraseCoverage = sumWeights(foundTextWords) / sumWeights(phrase.textWords);
  const questionBonus = search.isQuestion === phrase.text.endsWith('?') ? 0.1 : 0;
  const exactBonus = phrase.simplifiedText === search.simplifiedText ? 1 : 0;

  return searchCoverage + 0.4 * phraseCoverage + questionBonus + exactBonus;
}

/** Finds the phrase that was typed in full, if any. */
export function findExactPhrase(text: string): Phrase | undefined {
  const simplifiedText = simplify(text);

  return [...PHRASES.values()].find((phrase) => phrase.simplifiedText === simplifiedText);
}

export function hasOnlyFillerWords(text: string): boolean {
  return toSearchWords(text).every((word) => FILLER_WORDS.has(word));
}

/** Whether a text touches on something that should never get suggestions. */
export function isOffTopic(text: string): boolean {
  const simplifiedText = simplify(text);

  return (
    /\d/.test(simplifiedText) ||
    simplifiedText.split(' ').some((word) => OFF_TOPIC_WORDS.has(word)) ||
    OFF_TOPIC_COMBINATIONS.test(simplifiedText)
  );
}

/**
 * Finds the approved phrases that best match what was typed.
 * Returns nothing unless most of the meaning is covered, because no match is better than a misleading one.
 */
export function suggestPhrases(text: string, limit = 5): Phrase[] {
  // "Alone" is off topic, but everyone should be able to ask for space.
  const simplifiedText = simplify(text)
    .replace(/\bleave me alone\b/, 'space please')
    .split(' ')
    .map(shortenStretchedWord)
    .join(' ');

  if (isOffTopic(simplifiedText)) {
    return [];
  }

  if (hasOnlyFillerWords(simplifiedText)) {
    const exactPhrase = findExactPhrase(text);

    return exactPhrase ? [exactPhrase] : [];
  }

  const words = toSearchWords(simplifiedText);
  const search: Search = {
    words,
    simplifiedText,
    isQuestion: /\?\s*$/.test(text) || QUESTION_WORDS.includes(words[0]),
    isTyping: !/[\s.!?]$/.test(text),
  };
  const isNegative = words.includes('not');
  const results: { phrase: Phrase; score: number }[] = [];

  for (const phrase of PHRASES.values()) {
    const hasOppositeMeaning = isNegative && !phrase.textWords.has('not') && !phrase.extraWords.has('not');
    const score = hasOppositeMeaning ? null : scorePhrase(phrase, search);

    if (score !== null) {
      results.push({ phrase, score });
    }
  }

  return results
    .sort((first, second) => second.score - first.score)
    .slice(0, limit)
    .map((result) => result.phrase);
}
