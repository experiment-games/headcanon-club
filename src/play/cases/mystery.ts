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
}

const DIFFICULTIES: Record<Level, Difficulty> = {
  easy: { suspectCount: 4, clueCount: 2, notCount: 0, wrongClueCount: 0 },
  medium: { suspectCount: 6, clueCount: 3, notCount: 1, wrongClueCount: 0 },
  hard: { suspectCount: 8, clueCount: 4, notCount: 1, wrongClueCount: 1 },
  veryHard: { suspectCount: 8, clueCount: 4, notCount: 2, wrongClueCount: 1 },
};

const MISSING_THINGS: IconName[] = ['cake', 'toy', 'bell', 'star', 'comic', 'cocoa', 'feather', 'basketball'];

export function fits({ description }: Suspect, { trait, value, isNot }: Clue): boolean {
  return (description[trait] === value) !== isNot;
}

export function countFittingClues(suspect: Suspect, clues: Clue[]): number {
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

function createSuspect(): Suspect {
  const description = Object.fromEntries(
    TRAIT_NAMES.map((trait) => [trait, pickRandom<string>(TRAITS[trait])]),
  ) as Description;

  return { description, look: createLook(description) };
}

/** Picks a few different ones, in a random order. */
function pickSome<Item>(items: readonly Item[], count: number): Item[] {
  const left = [...items];

  return Array.from({ length: Math.min(count, left.length) }, () => left.splice(randomBelow(left.length), 1)[0]);
}

/** Makes up a clue that is right or wrong about someone. Null if nothing can be said about this trait. */
function createClue({ description }: Suspect, trait: Trait, isNot: boolean, isRight: boolean): Clue | null {
  const own = description[trait];
  const isOwn = isNot !== isRight;
  const values = TRAITS[trait].filter((value) => value !== 'none' && (value === own) === isOwn);

  return values.length ? { trait, value: pickRandom<string>(values), isNot } : null;
}

function createClues(culprit: Suspect, { clueCount, notCount, wrongClueCount }: Difficulty): Clue[] | null {
  const traits = pickSome(TRAIT_NAMES, clueCount);

  // The wrong one can be any of them.
  const wrongClues = pickSome([...traits.keys()], wrongClueCount);
  const clues = traits.map((trait, i) => createClue(culprit, trait, i < notCount, !wrongClues.includes(i)));

  return clues.every((clue) => clue !== null) ? pickSome(clues, clueCount) : null;
}

/** Whether only the culprit fits, every clue is of use, and none of them gives it away. */
function isFair(suspects: Suspect[], culprit: number, clues: Clue[], wrongClueCount: number): boolean {
  const wanted = clues.length - wrongClueCount;
  const counts = suspects.map((suspect) => countFittingClues(suspect, clues));
  const isUnique = counts.every((count, i) => (i === culprit ? count === wanted : count < wanted));
  const isEveryClueOpen = clues.every((clue) => suspects.filter((suspect) => fits(suspect, clue)).length >= 2);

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
    const suspects = Array.from({ length: suspectCount }, createSuspect);
    const culprit = randomBelow(suspectCount);
    const clues = createClues(suspects[culprit], difficulty);

    if (clues && isFair(suspects, culprit, clues, wrongClueCount)) {
      const others = [...suspects.keys()].filter((index) => index !== culprit);

      return {
        missing: pickRandom(MISSING_THINGS),
        suspects,
        clues,
        wrongClueCount,
        culprit,
        innocents: pickSome(others, Math.floor(suspectCount / 2) - 1),
      };
    }
  }
}
