import { mixColours } from '../drawing/colour';
import { isCalm } from '../settings';
import type { Character } from '../types';
import { clock } from '../world/state';
import type { IngredientId } from './ingredients';

// What the cauldron does to someone who stands in its circle. It only changes how they look and move, wears off by
// itself, and the player can end it at any time.

export const CHARM_SECONDS = 30;

/** How long it takes to get into a charm, and back out of it. */
const CHANGE_SECONDS = 0.5;

const FLOAT_HEIGHT = 11;
const BOB_HEIGHT = 2;
const BOB_SPEED = 2.2;

const BOUNCE_HEIGHT = 9;
const BOUNCES_PER_SECOND = 1.9;

/** How high a frog jumps with every step. */
const LEAP_HEIGHT = 7;

const RAINBOW = ['#ee5a5a', '#ee8a3c', '#ffc94d', '#6cc873', '#4fd1b8', '#5c8fd6', '#b079d8', '#e2559a'];
/** Slow, and blended, because quick changes of colour are flashes. */
const COLOURS_PER_SECOND = 1;
/** Each colour is a picture of its own, so there are only a few in between. */
const STEPS_BETWEEN_COLOURS = 4;

export interface Charm {
  ingredients: ReadonlySet<IngredientId>;
  startedAt: number;
  endsAt: number;
}

const charms = new Map<Character, Charm>();

export function charm(character: Character, ingredients: IngredientId[]): void {
  charms.set(character, {
    ingredients: new Set(ingredients),
    startedAt: clock.now,
    endsAt: clock.now + CHARM_SECONDS,
  });
}

export function getCharm(character: Character): Charm | null {
  const found = charms.get(character);

  return found && found.endsAt > clock.now ? found : null;
}

function hasIngredient(character: Character, ingredient: IngredientId): boolean {
  return getCharm(character)?.ingredients.has(ingredient) ?? false;
}

/** Turns someone back into themselves. */
export function endCharm(character: Character): void {
  const current = getCharm(character);

  if (current) {
    current.endsAt = Math.min(current.endsAt, clock.now + CHANGE_SECONDS);
  }
}

/** The same, but right away. */
export function removeCharm(character: Character): void {
  charms.delete(character);
}

export function removeOldCharms(): void {
  for (const character of charms.keys()) {
    if (!getCharm(character)) {
      charms.delete(character);
    }
  }
}

/** How far someone is into a charm, from 0 to 1. Starts slowly and ends slowly. */
function getStrength({ startedAt, endsAt }: Charm): number {
  const amount = Math.min(1, (clock.now - startedAt) / CHANGE_SECONDS, (endsAt - clock.now) / CHANGE_SECONDS);

  return amount * amount * (3 - 2 * amount);
}

export function isFrog(character: Character): boolean {
  return hasIngredient(character, 'lily');
}

export function isGlowing(character: Character): boolean {
  return hasIngredient(character, 'starDust');
}

export function isJingling(character: Character): boolean {
  return hasIngredient(character, 'bell');
}

/** The colour that someone has right now, or null for their own. When it is calm, it is the colour that they started with. */
export function getCharmColour(character: Character): string | null {
  const charm = getCharm(character);

  if (!charm?.ingredients.has('rainbow')) {
    return null;
  }

  const position = (isCalm() ? charm.startedAt : clock.now) * COLOURS_PER_SECOND;
  const i = Math.floor(position);

  const step = Math.floor((position - i) * STEPS_BETWEEN_COLOURS) / STEPS_BETWEEN_COLOURS;

  return mixColours(RAINBOW[i % RAINBOW.length], RAINBOW[(i + 1) % RAINBOW.length], step);
}

/** How much higher than normal someone is, in pixels. */
export function getCharmLift(character: Character): number {
  const current = getCharm(character);

  if (!current) {
    return 0;
  }

  const { ingredients, startedAt } = current;
  const age = clock.now - startedAt;
  const float = ingredients.has('feather') ? FLOAT_HEIGHT + Math.sin(age * BOB_SPEED) * BOB_HEIGHT : 0;
  const bounce = ingredients.has('spring') ? Math.abs(Math.sin(age * BOUNCES_PER_SECOND * Math.PI)) * BOUNCE_HEIGHT : 0;
  const isLeaping = ingredients.has('lily') && character.nextTile !== null;
  const leap = isLeaping ? Math.sin(character.stepProgress * Math.PI) * LEAP_HEIGHT : 0;

  return (float + bounce + leap) * getStrength(current);
}
