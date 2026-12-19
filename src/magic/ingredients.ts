import type { IconName } from '../drawing/icons';

export interface Ingredient {
  name: string;
  icon: IconName;
  /** What it does to the liquid, and the colour of its sparks. */
  colour: string;
}

/**
 * Everything that can go into the cauldron. Each does one thing to whoever is in the circle, and all of them work
 * together. A server would only receive these ids, so don't rename them.
 */
export const INGREDIENTS = {
  /** Floats a bit above the floor. */
  feather: { name: 'Feather', icon: 'feather', colour: '#8fd3e8' },
  /** Turns into a frog, with the same hat on. */
  lily: { name: 'Water lily', icon: 'lily', colour: '#6cc873' },
  /** Gives off light. */
  starDust: { name: 'Star dust', icon: 'star', colour: '#ffd76a' },
  /** Changes colour all the time. */
  rainbow: { name: 'Rainbow drop', icon: 'rainbow', colour: '#f08bb8' },
  /** Jingles with every step. */
  bell: { name: 'Little bell', icon: 'bell', colour: '#ee8a3c' },
  /** Can't stop bouncing. */
  spring: { name: 'Spring', icon: 'spring', colour: '#b79cff' },
} satisfies Record<string, Ingredient>;

export type IngredientId = keyof typeof INGREDIENTS;

export const INGREDIENT_IDS = Object.keys(INGREDIENTS) as IngredientId[];

/** How many of them fit in the cauldron. */
export const MOST_INGREDIENTS = 3;
