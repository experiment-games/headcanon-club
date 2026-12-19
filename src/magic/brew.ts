import { CATALOGUE } from '../furniture/catalogue';
import { getCoveredTiles } from '../furniture/geometry';
import type { Character, Furniture, Point } from '../types';
import { clock, room } from '../world/state';
import { charm } from './charms';
import { INGREDIENT_IDS, type IngredientId, MOST_INGREDIENTS } from './ingredients';

// The cauldron casts a spell by itself, with what is in it. Nobody drinks it, eats it or breathes it in: sparks fly out
// of it to the circle on the floor. Only who stands in that gets the spell, so everyone decides for themselves.

/** How long an ingredient is in the air before it lands in the cauldron. */
export const DROP_SECONDS = 0.6;

/** How long after the spell there are sparks. */
export const BURST_SECONDS = 1.1;

/** The cauldron's state when there is nothing in it. After that, it is the number of the last ingredient. */
const EMPTY_STATE = 0;

/** Something on its way into the cauldron. */
export interface Drop {
  ingredient: IngredientId;
  from: Point;
  startedAt: number;
}

interface Burst {
  cauldron: Furniture;
  ingredients: IngredientId[];
  startedAt: number;
}

export const brew = {
  /** The cauldron that the player is at. */
  cauldron: null as Furniture | null,
  /** What is in it, or on its way. */
  ingredients: [] as IngredientId[],
  drops: [] as Drop[],
  burst: null as Burst | null,
};

export function isCauldron({ type }: Furniture): boolean {
  return CATALOGUE[type].isCauldron === true;
}

/** The tiles of the circle around a cauldron. */
export function listCircleTiles(cauldron: Furniture): Point[] {
  for (const { type, x, y, rotation } of room.furniture) {
    const definition = CATALOGUE[type];
    const tiles = definition.isMagicCircle ? getCoveredTiles(definition, x, y, rotation) : [];

    if (tiles.some((tile) => tile.x === cauldron.x && tile.y === cauldron.y)) {
      return tiles;
    }
  }

  return [];
}

/** Everyone who chose to take part. */
export function listInCircle(cauldron: Furniture): Character[] {
  const tiles = listCircleTiles(cauldron);

  return room.characters.filter(
    ({ kind, x, y }) => kind === 'avatar' && tiles.some((tile) => tile.x === x && tile.y === y),
  );
}

/** Goes to a cauldron, or leaves it for null. What was in it is gone then. */
export function setCauldron(cauldron: Furniture | null): void {
  if (brew.cauldron) {
    brew.cauldron.state = EMPTY_STATE;
  }

  Object.assign(brew, { cauldron, ingredients: [], drops: [] });
}

export function canAdd(ingredient: IngredientId): boolean {
  const { cauldron, ingredients } = brew;

  return cauldron !== null && ingredients.length < MOST_INGREDIENTS && !ingredients.includes(ingredient);
}

/** Lets an ingredient fly into the cauldron. Returns false if there is no space, or if it is in there already. */
export function addIngredient(ingredient: IngredientId, from: Point): boolean {
  if (!canAdd(ingredient)) {
    return false;
  }

  brew.ingredients.push(ingredient);
  brew.drops.push({ ingredient, from, startedAt: clock.now });

  return true;
}

/** Whether there is something in the cauldron, and nothing on its way any more. */
export function canStir(): boolean {
  return brew.cauldron !== null && brew.ingredients.length > 0 && !brew.drops.length;
}

/** Casts the spell, and returns who got it. The cauldron is empty after that. */
export function stir(): Character[] {
  const { cauldron, ingredients } = brew;

  if (!cauldron || !canStir()) {
    return [];
  }

  const charmed = listInCircle(cauldron);
  charmed.forEach((character) => charm(character, ingredients));
  brew.burst = { cauldron, ingredients, startedAt: clock.now };
  brew.ingredients = [];
  cauldron.state = EMPTY_STATE;

  return charmed;
}

/** Lets ingredients land, and returns those that did. Called every frame. */
export function updateBrew(): IngredientId[] {
  const { cauldron, drops, burst } = brew;
  const landed = drops.filter(({ startedAt }) => clock.now - startedAt >= DROP_SECONDS).map((drop) => drop.ingredient);

  if (landed.length) {
    brew.drops = drops.filter(({ ingredient }) => !landed.includes(ingredient));
    const last = landed[landed.length - 1];
    cauldron!.state = INGREDIENT_IDS.indexOf(last) + 1;
  }

  if (burst && clock.now - burst.startedAt > BURST_SECONDS) {
    brew.burst = null;
  }

  return landed;
}
