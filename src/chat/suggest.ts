import { ENGLISH, texts } from '../languages/texts';
import { isWithinOneTypo, simplify } from '../text';
import { isSaidInClub } from '../themeChoices';
import type { BotLineKind } from './botLines';
import { type Listener, TOPICS } from './phrases';
import { ALIASES, FILLER_WORDS, PLURAL_ENDINGS, QUESTION_WORDS } from './searchWords';

export interface Phrase {
  id: string;
  topic: string;
  text: string;
  /** Tells in every language whether it is about something that a parent left out. */
  englishText: string;
  isQuestion: boolean;
  /** What guests answer with. */
  reply: BotLineKind;
  listener?: Listener;
  /** Used to recognise the phrase when it is typed in full. */
  simplifiedText: string;
  textWords: Set<string>;
  extraWords: Set<string>;
}

interface PhraseTexts {
  text: string;
  /** Other words that should find it. */
  search?: string;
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

/** A word without its ending for more than one needs at least this many letters. */
const MINIMUM_STEM_LENGTH = 3;

function removePlural(word: string): string {
  if (FILLER_WORDS.has(word)) {
    return word;
  }

  const ending = PLURAL_ENDINGS.find((possibleEnding) => word.endsWith(possibleEnding)) ?? '';
  const stem = word.slice(0, word.length - ending.length);

  // The same letter twice is a part of the word, as in "grass".
  return stem.length >= MINIMUM_STEM_LENGTH && stem.at(-1) !== ending[0] ? stem : word;
}

function toSearchWords(text: string): string[] {
  return simplify(text)
    .split(' ')
    .filter(Boolean)
    .flatMap((word) => (ALIASES.get(word) ?? word).split(' '))
    .map(removePlural);
}

/** The texts of every phrase, by its id. */
const PHRASE_TEXTS: Record<string, PhraseTexts> = texts.phrases;
const ENGLISH_TEXTS: Record<string, PhraseTexts> = ENGLISH.phrases;

export const PHRASES = new Map<string, Phrase>();

for (const [topic, { phrases, reply: topicReply = 'reaction', listener: topicListener }] of Object.entries(TOPICS)) {
  for (const { id, reply, listener = topicListener } of phrases) {
    const { text, search = '' } = PHRASE_TEXTS[id];
    const isQuestion = text.endsWith('?');

    PHRASES.set(id, {
      id,
      topic,
      text,
      englishText: ENGLISH_TEXTS[id].text,
      isQuestion,
      reply: reply ?? (isQuestion ? 'answer' : topicReply),
      listener,
      simplifiedText: simplify(text),
      textWords: new Set(toSearchWords(text)),
      extraWords: new Set(toSearchWords(search)),
    });
  }
}

/** Everything that the player can say now, about what is in the club. */
export function listPhrases(): Phrase[] {
  return [...PHRASES.values()].filter(({ englishText, topic }) => isSaidInClub(englishText, topic));
}

const VOCABULARY = new Set([...PHRASES.values()].flatMap((phrase) => [...phrase.textWords, ...phrase.extraWords]));

/** Turns "heyyyy" into "hey" and "coool" into "cool". */
function shortenStretchedWord(word: string): string {
  const stretchedLetters = /(.)\1{2,}/g;
  const withDoubleLetters = word.replace(stretchedLetters, '$1$1');
  const isKnown = ALIASES.has(withDoubleLetters) || VOCABULARY.has(removePlural(withDoubleLetters));

  return isKnown ? withDoubleLetters : word.replace(stretchedLetters, '$1');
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
  const questionBonus = search.isQuestion === phrase.isQuestion ? 0.1 : 0;
  const exactBonus = phrase.simplifiedText === search.simplifiedText ? 1 : 0;

  return searchCoverage + 0.4 * phraseCoverage + questionBonus + exactBonus;
}

/** Finds the phrase that was typed in full, if any. */
export function findExactPhrase(text: string): Phrase | undefined {
  const simplifiedText = simplify(text);

  return listPhrases().find((phrase) => phrase.simplifiedText === simplifiedText);
}

export function hasOnlyFillerWords(text: string): boolean {
  return toSearchWords(text).every((word) => FILLER_WORDS.has(word));
}

/**
 * Finds the approved phrases that best match what was typed.
 * Returns nothing unless most of the meaning is covered, because no match is better than a misleading one.
 */
export function suggestPhrases(text: string, limit = 5): Phrase[] {
  const simplifiedText = simplify(text).split(' ').map(shortenStretchedWord).join(' ');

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

  for (const phrase of listPhrases()) {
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
