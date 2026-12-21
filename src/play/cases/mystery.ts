import { BODY_SHAPES } from '../../avatar/bodyShapes';
import { LOOK_COLOURS } from '../../avatar/looks';
import { wear } from '../../clothing/wardrobe';
import type { IconName } from '../../drawing/icons';
import { pickRandom, randomBelow } from '../../random';
import type { Look } from '../../types';
import type { Level } from '../level';

// A case is made up by the game: a few guests, and clues that fit only one of them. At the hardest level, one of the clues
// is wrong, so that the player has to find out who fits all but one.

/** What a clue can be about, with everything that it can be. The colours are far enough apart to tell them from each other. */
export const TRAITS = {
  hat: ['cap', 'beanie', 'sunHat', 'catEars', 'none'],
  face: ['glasses', 'sunglasses', 'none'],
  extra: ['scarf', 'shoulderParrot', 'none'],
  top: ['#ee5a5a', '#ffc94d', '#6cc873', '#3f7fe0', '#f6efe2'],
  hair: ['#2b2238', '#b5522f', '#f4d35e', '#3fb8d9', '#e9e6f2'],
} as const;

export type Trait = keyof typeof TRAITS;

const TRAIT_NAMES = Object.keys(TRAITS) as Trait[];

/** A piece of clothing always has the same colour, because a clue is only about what it is. */
export const GARMENT_COLOURS = {
  cap: '#ee5a5a',
  beanie: '#ffc94d',
  sunHat: '#f6efe2',
  catEars: '#2a2740',
  glasses: '#ee5a5a',
  sunglasses: '#2a2740',
  scarf: '#4fd1b8',
  shoulderParrot: '#6cc873',
};

/** Long hair and curls, which can be seen below every hat. */
const HAIR_STYLES = [1, 4];

export type Description = Record<Trait, string>;

export interface Suspect {
  description: Description;
  look: Look;
}

export interface Clue {
  trait: Trait;
  value: string;
  /** Whether it tells what someone doesn't have. */
  isNot: boolean;
}

export interface Mystery {
  /** What somebody took. It always was a surprise for someone. */
  missing: IconName;
  suspects: Suspect[];
  clues: Clue[];
  /** How many of the clues are wrong. The player knows this, but not which. */
  wrongClueCount: number;
  /** The index of who took it. */
  culprit: number;
  /** Who can be left out for a player with help, as indexes. */
  innocents: number[];
}

interface Difficulty {
  suspectCount: number;
  clueCount: number;
  /** How many clues tell what someone doesn't have. */
  notCount: number;
  wrongClueCount: number;
  /**
   * The share of the suspects that every clue has to fit, so that no single thing gives the culprit away. Every other
   * suspect then just misses, and fits one clue less than the culprit. Without this, a clue fits at least two of them.
   */
  fitShare: number;
}

const DIFFICULTIES: Record<Level, Difficulty> = {
  easy: { suspectCount: 4, clueCount: 2, notCount: 0, wrongClueCount: 0, fitShare: 0 },
  medium: { suspectCount: 6, clueCount: 3, notCount: 1, wrongClueCount: 0, fitShare: 0 },
  hard: { suspectCount: 8, clueCount: 4, notCount: 1, wrongClueCount: 1, fitShare: 0 },
  veryHard: { suspectCount: 8, clueCount: 4, notCount: 2, wrongClueCount: 1, fitShare: 0.5 },
};

const MISSING_THINGS: IconName[] = ['cake', 'toy', 'bell', 'star', 'comic', 'cocoa', 'feather', 'basketball'];

/** Someone with a description, whether they are dressed yet or not. */
type Described = Pick<Suspect, 'description'>;

export function fits({ description }: Described, { trait, value, isNot }: Clue): boolean {
  return (description[trait] === value) !== isNot;
}

export function countFittingClues(suspect: Described, clues: Clue[]): number {
  return clues.filter((clue) => fits(suspect, clue)).length;
}

function createLook({ hat, face, extra, top, hair }: Description): Look {
  const worn = [hat, face, extra].filter((id) => id !== 'none') as (keyof typeof GARMENT_COLOURS)[];

  return {
    body: randomBelow(BODY_SHAPES.length),
    skin: pickRandom(LOOK_COLOURS.skin).colour,
    hair,
    style: pickRandom(HAIR_STYLES),
    clothes: wear({ tshirt: top, ...Object.fromEntries(worn.map((id) => [id, GARMENT_COLOURS[id]])) }),
  };
}

function createDescription(): Description {
  return Object.fromEntries(TRAIT_NAMES.map((trait) => [trait, pickRandom<string>(TRAITS[trait])])) as Description;
}

/** Suspects with a random look. They are only dressed once their case is fair, because many cases are thrown away. */
function describeSuspects(count: number): Described[] {
  return Array.from({ length: count }, () => ({ description: createDescription() }));
}

/** Someone who fits exactly the clues with these indexes. */
function describeNearMiss(clues: Clue[], fitting: number[]): Described | null {
  const description = createDescription();

  for (const [i, clue] of clues.entries()) {
    const values = TRAITS[clue.trait].filter(
      (value) => fits({ description: { ...description, [clue.trait]: value } }, clue) === fitting.includes(i),
    );

    if (!values.length) {
      return null;
    }

    description[clue.trait] = pickRandom<string>(values);
  }

  return { description };
}

/**
 * Innocent suspects who each fit one clue less than the culprit, chosen so that every clue fits enough of all
 * suspects. Null if that didn't work out.
 */
function describeNearMisses(
  culprit: Described,
  clues: Clue[],
  { suspectCount, wrongClueCount, fitShare }: Difficulty,
): Described[] | null {
  const fewestFitting = Math.ceil(suspectCount * fitShare);
  const clueIndexes = [...clues.keys()];

  for (let attempt = 0; attempt < 50; attempt++) {
    const fittings = Array.from({ length: suspectCount - 1 }, () =>
      pickSome(clueIndexes, clues.length - wrongClueCount - 1),
    );
    const isEnough = clues.every(
      (clue, i) =>
        Number(fits(culprit, clue)) + fittings.filter((fitting) => fitting.includes(i)).length >= fewestFitting,
    );
    const innocents = isEnough ? fittings.map((fitting) => describeNearMiss(clues, fitting)) : [];

    if (isEnough && innocents.every((innocent) => innocent !== null)) {
      return innocents;
    }
  }

  return null;
}

/** Everyone in a case, in a random order, and where the culprit is among them. Null if no case came out of it. */
function describeCase(difficulty: Difficulty): { described: Described[]; culprit: number; clues: Clue[] } | null {
  const { suspectCount, fitShare } = difficulty;

  if (!fitShare) {
    const described = describeSuspects(suspectCount);
    const culprit = randomBelow(suspectCount);
    const clues = createClues(described[culprit], difficulty);

    return clues && { described, culprit, clues };
  }

  const [culpritDescribed] = describeSuspects(1);
  const clues = createClues(culpritDescribed, difficulty);
  const innocents = clues && describeNearMisses(culpritDescribed, clues, difficulty);

  if (!clues || !innocents) {
    return null;
  }

  const culprit = randomBelow(suspectCount);
  const described = innocents.toSpliced(culprit, 0, culpritDescribed);

  return { described, culprit, clues };
}

/** Picks a few different ones, in a random order. */
function pickSome<Item>(items: readonly Item[], count: number): Item[] {
  const left = [...items];

  return Array.from({ length: Math.min(count, left.length) }, () => left.splice(randomBelow(left.length), 1)[0]);
}

/** Makes up a clue that is right or wrong about someone. Null if nothing can be said about this trait. */
function createClue({ description }: Described, trait: Trait, isNot: boolean, isRight: boolean): Clue | null {
  const own = description[trait];
  const isOwn = isNot !== isRight;
  const values = TRAITS[trait].filter((value) => value !== 'none' && (value === own) === isOwn);

  return values.length ? { trait, value: pickRandom<string>(values), isNot } : null;
}

function createClues(culprit: Described, { clueCount, notCount, wrongClueCount }: Difficulty): Clue[] | null {
  const traits = pickSome(TRAIT_NAMES, clueCount);

  // The wrong one can be any of them.
  const wrongClues = pickSome([...traits.keys()], wrongClueCount);
  const clues = traits.map((trait, i) => createClue(culprit, trait, i < notCount, !wrongClues.includes(i)));

  return clues.every((clue) => clue !== null) ? pickSome(clues, clueCount) : null;
}

/** Whether only the culprit fits, every clue is of use, and none of them gives it away. */
function isFair(
  suspects: Described[],
  culprit: number,
  clues: Clue[],
  { wrongClueCount, fitShare }: Difficulty,
): boolean {
  const wanted = clues.length - wrongClueCount;
  const counts = suspects.map((suspect) => countFittingClues(suspect, clues));
  const isUnique = counts.every((count, i) => (i === culprit ? count === wanted : count < wanted));
  const fewestFitting = Math.max(2, Math.ceil(suspects.length * fitShare));
  const isEveryClueOpen = clues.every(
    (clue) => suspects.filter((suspect) => fits(suspect, clue)).length >= fewestFitting,
  );

  // With a wrong clue in between, leaving one out always changes everything.
  const isEveryClueNeeded =
    wrongClueCount > 0 ||
    clues.every((left) => {
      const others = clues.filter((clue) => clue !== left);

      return suspects.filter((suspect) => countFittingClues(suspect, others) === others.length).length > 1;
    });

  return isUnique && isEveryClueOpen && isEveryClueNeeded;
}

/** Makes up cases until there is one that can be solved, which takes a few dozen at most. */
export function createMystery(level: Level): Mystery {
  const difficulty = DIFFICULTIES[level];
  const { suspectCount, wrongClueCount } = difficulty;

  for (;;) {
    const made = describeCase(difficulty);

    if (made && isFair(made.described, made.culprit, made.clues, difficulty)) {
      const { described, culprit, clues } = made;
      const others = [...described.keys()].filter((index) => index !== culprit);

      return {
        missing: pickRandom(MISSING_THINGS),
        suspects: described.map(({ description }) => ({ description, look: createLook(description) })),
        clues,
        wrongClueCount,
        culprit,
        innocents: pickSome(others, Math.floor(suspectCount / 2) - 1),
      };
    }
  }
}
