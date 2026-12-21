import type { IconName } from '../drawing/icons';
import { getMiddle } from '../furniture/middle';
import type { Character, Furniture } from '../types';
import { getHeight, getPosition } from '../world/characters';
import { clock } from '../world/state';

/** An icon that floats up above someone or something, to show how it went. */
export interface Effect {
  icon: IconName;
  x: number;
  y: number;
  /** Where it starts, in pixels above the floor. */
  height: number;
  createdAt: number;
}

export const EFFECT_SECONDS = 1.4;

const FURNITURE_EFFECT_HEIGHT = 46;

/** How far apart the icons in a stack are, in pixels. They overlap a little, like a pile of coins. */
const STACK_STEP = 5;

export const effects: Effect[] = [];

function getCharacterPlace(character: Character): { x: number; y: number; height: number } {
  const [x, y] = getPosition(character);

  return { x, y, height: getHeight(character) };
}

function getFurniturePlace(furniture: Furniture): { x: number; y: number; height: number } {
  return { ...getMiddle(furniture), height: FURNITURE_EFFECT_HEIGHT };
}

/** Shows an icon above someone or something. Several of them float up as a stack. */
export function showEffect(target: Character | Furniture, icon: IconName, count = 1): void {
  const { x, y, height } = 'path' in target ? getCharacterPlace(target) : getFurniturePlace(target);

  for (let i = 0; i < count; i++) {
    effects.push({ icon, x, y, height: height + i * STACK_STEP, createdAt: clock.now });
  }
}

export function removeOldEffects(): void {
  while (effects.length && clock.now - effects[0].createdAt > EFFECT_SECONDS) {
    effects.shift();
  }
}

export function removeAllEffects(): void {
  effects.length = 0;
}
