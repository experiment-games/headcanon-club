import { simplify } from '../text';
import { ENGLISH, type Texts, type TextTree } from './texts';

// What is missing or wrong in the file of a language. Only the tests and tools/language.js use this.

/** Every text by the way to it, such as "furniture.sofa.name". */
type FlatTexts = Map<string, string>;

/** Leaves out the lists of words, because every language has its own. */
function flatten({ chat: _chat, names: _names, ...groups }: Texts): FlatTexts {
  const flat: FlatTexts = new Map();

  const add = (path: string, tree: TextTree) => {
    if (typeof tree === 'string') {
      flat.set(path, tree);
    } else {
      Object.entries(tree).forEach(([key, part]) => add(path ? `${path}.${key}` : key, part));
    }
  };

  add('', groups);

  return flat;
}

/** The places for values in a text, in alphabetical order. */
function listPlaces(text: string): string {
  return (text.match(/\{\w+\}/g) ?? []).sort().join();
}

function findTextProblems(sources: FlatTexts, translated: FlatTexts): string[] {
  const missing = [...sources.keys()].filter((path) => !translated.get(path)?.trim());
  const unknown = [...translated.keys()].filter((path) => !sources.has(path));
  const changed = [...sources].filter(
    ([path, source]) => translated.get(path) && listPlaces(source) !== listPlaces(translated.get(path)!),
  );

  return [
    ...missing.map((path) => `${path} is missing`),
    ...unknown.map((path) => `${path} is not in the game`),
    ...changed.map(([path, source]) => `${path} has other places for values than "${source}"`),
  ];
}

/** Guests answer a question in another way, and the chat can't tell two phrases apart that look the same. */
function findPhraseProblems(phrases: Texts['phrases']): string[] {
  const seen = new Set<string>();

  return Object.entries(ENGLISH.phrases).flatMap(([id, { text: source }]) => {
    const text = phrases?.[id as keyof typeof phrases]?.text;

    if (!text) {
      return [];
    }

    const simplified = simplify(text);
    const isDouble = seen.has(simplified);
    seen.add(simplified);

    return [
      ...(source.endsWith('?') === text.endsWith('?') ? [] : [`phrases.${id} is a question in only one language`]),
      ...(isDouble ? [`phrases.${id} says the same as another phrase`] : []),
    ];
  });
}

function findWordProblems({ chat, names }: Texts, maximumNameLength: number): string[] {
  const { shorthand, ...lists } = chat;
  const empty = Object.entries({ ...lists, ...names }).filter(([, words]) => !words.trim());
  const longestLength = [names.first, names.last]
    .map((words) => Math.max(...words.split(/\s+/).map((name) => name.length)))
    .reduce((sum, length) => sum + length, 1);

  return [
    ...empty.map(([name]) => `there are no words for "${name}"`),
    ...(Object.keys(shorthand).length ? [] : ['there are no words for "shorthand"']),
    ...(longestLength > maximumNameLength ? ['names can become too long'] : []),
  ];
}

/** Lists everything that is missing or wrong in a translation. */
export function findTranslationProblems(translation: Texts, maximumNameLength: number): string[] {
  return [
    ...findTextProblems(flatten(ENGLISH), flatten(translation)),
    ...findPhraseProblems(translation.phrases),
    ...findWordProblems(translation, maximumNameLength),
  ];
}
