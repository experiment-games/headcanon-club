// Everything that can be in a blender, as states of the item. The job at the juice bar works with the same numbers.

export type FruitId = 'strawberry' | 'pineapple' | 'blueberry';

const FRUIT_IDS: FruitId[] = ['strawberry', 'pineapple', 'blueberry'];

export const FRUIT_COLOURS: Record<FruitId, string> = {
  strawberry: '#ee4b4b',
  pineapple: '#ffc83d',
  blueberry: '#4f7fe8',
};

/** What comes out of two fruits: their own colour, or that of both mixed like paint. */
export const MIXES = {
  redJuice: { fruits: ['strawberry', 'strawberry'], colour: FRUIT_COLOURS.strawberry },
  yellowJuice: { fruits: ['pineapple', 'pineapple'], colour: FRUIT_COLOURS.pineapple },
  blueJuice: { fruits: ['blueberry', 'blueberry'], colour: FRUIT_COLOURS.blueberry },
  orangeJuice: { fruits: ['strawberry', 'pineapple'], colour: '#ff8f33' },
  greenJuice: { fruits: ['pineapple', 'blueberry'], colour: '#5fbf52' },
  purpleJuice: { fruits: ['strawberry', 'blueberry'], colour: '#9a5fd6' },
} satisfies Record<string, { fruits: [FruitId, FruitId]; colour: string }>;

export type MixId = keyof typeof MIXES;

export const MIX_IDS = Object.keys(MIXES) as MixId[];

/** A blender is empty, has one fruit, has a juice, or is mixing one. */
const FIRST_JUICE = 1 + FRUIT_IDS.length;
const FIRST_MIXING = FIRST_JUICE + MIX_IDS.length;

export const BLENDER_STATE_COUNT = FIRST_MIXING + MIX_IDS.length;

export interface BlenderLook {
  colour: string | null;
  /** How much of it is filled, from 0 to 1. */
  level: number;
  isMixing: boolean;
}

export function findMix([first, second]: FruitId[]): MixId {
  return MIX_IDS.find((id) => {
    const { fruits } = MIXES[id];

    return (fruits[0] === first && fruits[1] === second) || (fruits[0] === second && fruits[1] === first);
  })!;
}

export function getBlenderState(fruits: FruitId[], isMixing: boolean): number {
  if (fruits.length < 2) {
    return fruits.length ? 1 + FRUIT_IDS.indexOf(fruits[0]) : 0;
  }

  return (isMixing ? FIRST_MIXING : FIRST_JUICE) + MIX_IDS.indexOf(findMix(fruits));
}

export function getBlenderLook(state: number): BlenderLook {
  if (state === 0) {
    return { colour: null, level: 0, isMixing: false };
  }

  if (state < FIRST_JUICE) {
    return { colour: FRUIT_COLOURS[FRUIT_IDS[state - 1]], level: 0.4, isMixing: false };
  }

  const isMixing = state >= FIRST_MIXING;

  return { colour: MIXES[MIX_IDS[state - (isMixing ? FIRST_MIXING : FIRST_JUICE)]].colour, level: 0.85, isMixing };
}
