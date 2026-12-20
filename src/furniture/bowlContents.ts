// Everything that can be in a bowl of noodles, as states of the item. The job at the noodle stand works with the same
// numbers.

export const SOUPS = {
  red: { colour: '#e2574c', letter: 'r' },
  green: { colour: '#5fa845', letter: 'e' },
};

export const NOODLES = {
  thin: { colour: '#ffd166', letter: 'y' },
  thick: { colour: '#fffdf6', letter: 'w' },
};

/** The letters are those of the icon: the topping itself, and its middle. */
export const TOPPINGS = {
  egg: { colour: '#fffdf6', middle: '#ffc94d', letters: ['w', 'y'] },
  fishCake: { colour: '#fffdf6', middle: '#f08bb8', letters: ['p', 'w'] },
  mushroom: { colour: '#a8683a', middle: '#e8b48c', letters: ['n', 's'] },
};

export type SoupId = keyof typeof SOUPS;
export type NoodleId = keyof typeof NOODLES;
export type ToppingId = keyof typeof TOPPINGS;

const SOUP_IDS = Object.keys(SOUPS) as SoupId[];
const NOODLE_IDS = Object.keys(NOODLES) as NoodleId[];
const TOPPING_IDS = Object.keys(TOPPINGS) as ToppingId[];

/** What is in a bowl. It is full once it has one of each. */
export interface BowlContents {
  soup: SoupId | null;
  noodles: NoodleId | null;
  topping: ToppingId | null;
}

export type FullBowl = { [Part in keyof BowlContents]: NonNullable<BowlContents[Part]> };

export const EMPTY_BOWL: BowlContents = { soup: null, noodles: null, topping: null };

export type BowlId = `${SoupId}${Capitalize<NoodleId>}${Capitalize<ToppingId>}Bowl`;

function capitalize(text: string): string {
  return text[0].toUpperCase() + text.slice(1);
}

function getBowlId({ soup, noodles, topping }: FullBowl): BowlId {
  return `${soup}${capitalize(noodles)}${capitalize(topping)}Bowl` as BowlId;
}

/** Every bowl that someone can order. */
export const BOWLS: (FullBowl & { id: BowlId })[] = SOUP_IDS.flatMap((soup) =>
  NOODLE_IDS.flatMap((noodles) =>
    TOPPING_IDS.map((topping) => ({ soup, noodles, topping, id: getBowlId({ soup, noodles, topping }) })),
  ),
);

/** Creates something for every bowl, by its id. */
export function createForBowls<Made>(create: (bowl: FullBowl) => Made): Record<BowlId, Made> {
  return Object.fromEntries(BOWLS.map((bowl) => [bowl.id, create(bowl)])) as Record<BowlId, Made>;
}

/** Counts nothing as the first option of each part. */
const SOUP_COUNT = SOUP_IDS.length + 1;
const NOODLE_COUNT = NOODLE_IDS.length + 1;
const TOPPING_COUNT = TOPPING_IDS.length + 1;

export const BOWL_STATE_COUNT = SOUP_COUNT * NOODLE_COUNT * TOPPING_COUNT;

export function getBowlState({ soup, noodles, topping }: BowlContents): number {
  const soupNumber = soup ? SOUP_IDS.indexOf(soup) + 1 : 0;
  const noodleNumber = noodles ? NOODLE_IDS.indexOf(noodles) + 1 : 0;
  const toppingNumber = topping ? TOPPING_IDS.indexOf(topping) + 1 : 0;

  return soupNumber + SOUP_COUNT * (noodleNumber + NOODLE_COUNT * toppingNumber);
}

export function getBowlContents(state: number): BowlContents {
  const rest = Math.floor(state / SOUP_COUNT);

  return {
    soup: SOUP_IDS[(state % SOUP_COUNT) - 1] ?? null,
    noodles: NOODLE_IDS[(rest % NOODLE_COUNT) - 1] ?? null,
    topping: TOPPING_IDS[Math.floor(rest / NOODLE_COUNT) - 1] ?? null,
  };
}
