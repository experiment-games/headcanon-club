function splitWords(text: string): string[] {
  return text.trim().split(/\s+/);
}

/**
 * Searches with one of these words never get a suggestion.
 * Otherwise a harmless-looking near miss could work as a wink.
 */
export const OFF_TOPIC_WORDS = new Set(
  splitWords(`
    old age aged year years birthday born
    school class grade teacher
    where live address street town country home
    phone number call text email mail link url
    snap snapchat discord insta instagram whatsapp tiktok telegram skype
    alone lonely secret secrets private dm irl
    parent parents mom mum mommy mummy dad daddy mother father
    pic pics picture pictures photo photos selfie camera cam webcam video
    kiss sexy sex body naked bed
    bald baldy shave shaved shaven
    boy boys girl girls boyfriend girlfriend gf bf date dating single marry
    money buy pay coin coins price cost rich poor trade gift
    balls booty juicy
    nood noods nude nudes steal stole thief
  `),
);

const OFF_TOPIC_PATTERNS = [
  'meet up|meet me|meet irl|come over|real life|real name|turn around|take off|sleep with',
  '(love|like|want|need|miss|missed) (u|you)|(love|like) me',

  // Words that are fine for a race, an animal or a level, but not for a person
  '(what|your|ur) race|race (r|are) (u|you)',
  '(pet|brush|feed|polish) (me|u|you)',
  '(you are|u are|you r|u r|youre|ur) ((so|such|very|really|just) )?(a|an|cute|easy)',
  '(nice|your|ur) feet',
  '(my|your|ur|nice|big|long) wand',

  // Spells are for things, and never for a person
  '(spell|magic) (on|for) (me|u|you)',
  '(wake|woke|float|enchant|change|changed|transform|turn|glow) (me|u|you)',

  // Brooms are for everyone, and nobody is asked along
  '(fly|ride) (with )?(me|us|u|you)|(my|your|ur|a) ride|ride (my|your|ur)',

  // Walks are for everyone too, and steps are only there to get somewhere
  '(walk|walking) (with )?(me|us|u|you)',
  '(fall|fell|falling|jump|push|pushed|throw|threw|trip) (\\w+ )*down',

  // The only city to talk about is the one in the game
  '(?<!night )city',

  // Skates are for everyone, and a trick is never played on a person
  '(skate|skating|slide) (with )?(me|us|u|you)|(skate|skating) away|trick (me|u|you)|(took|take|taking) (me|u|you)',

  // A runaway is always a book
  '(run|ran|running|fly|lets) away|runaway (with|from|to|and)|(a|am|im|you|u) runaway|draw (me|u|you)',
  '(under|open|off|inside) (my|your|ur|the) robe',

  // The boat takes everyone, and nobody is asked along
  '(sail|row|raft|drift|swim) (with )?(me|us|u|you)|(sail|sailing|row|swim) away|(my|your|ur) (boat|raft|ship|deck|treasure|chest)',
  'ship (me|us|u|you|them)',

  // Wires, sparks and bolts are for machines, and never for a person
  '(wire|plug|connect|spark|turn|switch|charge|oil|fix|repair|lift) (me|us|u|you)',
  'spark (with|between)|(a|my|your|ur|the) spark (with|for)|connect (with|to) (me|us|u|you)',
  '(you are|u are|you r|u r|youre|ur) (robot|broken)|screw|(pull|push|step|stack) (on )?(my|me|your|ur|you|u)',
  '(my|your|ur) (basket|lever|tool|tools)',
];

export const OFF_TOPIC_COMBINATIONS = new RegExp(`\\b(${OFF_TOPIC_PATTERNS.join('|')})\\b`);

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
