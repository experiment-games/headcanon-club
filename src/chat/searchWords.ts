function splitWords(text: string): string[] {
  return text.trim().split(/\s+/);
}

/** Words that say little about what someone means. */
export const FILLER_WORDS = new Set(
  splitWords(`
    i a an the is am are to it this that you your my me we do does so of in on at and be for with
    can have here there really very let want just some hot
  `),
);

const POSITIVE_WORDS = splitWords(`
  love like liked cool awesome great amazing sick fire lit dope best
  pretty beautiful lovely good epic neat sweet wonderful
`);

const NEGATIVE_WORDS = splitWords('hate bad boring ugly awful terrible');

const NEGATIONS = splitWords('no nope nah nee never dont doesnt didnt wont isnt arent');

const SHORTHAND = {
  u: 'you',
  ur: 'your',
  r: 'are',
  w: 'with',
  nite: 'night',
  wanna: 'want to',
  gonna: 'go',
  thx: 'thank',
  thanks: 'thank',
  ty: 'thank',
  tysm: 'thank',
  np: 'not problem',
  gl: 'nice luck',
  gj: 'nice job',
  gg: 'nice game',
  idk: 'i not know',
  omg: 'wow',
  lol: 'haha',
  lmao: 'haha',
  hihi: 'haha',
  pls: 'please',
  plz: 'please',
  im: 'i',
  ill: 'i',
  id: 'i',
  ive: 'i',
  youre: 'you are',
  were: 'we',
  lets: 'let',
  thats: 'that',
  its: 'it',
  hows: 'how is',
  whats: 'what is',
  cant: 'not can',
  cannot: 'not can',
  couch: 'sofa',
  music: 'song',
  colors: 'colour',
  color: 'colour',
};

/**
 * Words that are treated as if something else was typed. This applies to searches and phrases alike.
 * Everything negative becomes "not", so that "i hate this song" never finds "I love this song!".
 */
export const ALIASES = new Map<string, string>([
  ...POSITIVE_WORDS.map((word): [string, string] => [word, 'nice']),
  ...NEGATIVE_WORDS.map((word): [string, string] => [word, 'not nice']),
  ...NEGATIONS.map((word): [string, string] => [word, 'not']),
  ...Object.entries(SHORTHAND),
]);
