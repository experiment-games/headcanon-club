import type { IconName } from '../drawing/icons';
import type { Character } from '../types';
import { getPosition } from '../world/characters';
import { clock } from '../world/state';

/** An icon that floats up above someone, to show how they feel about what happened. */
export interface Effect {
  icon: IconName;
  x: number;
  y: number;
  createdAt: number;
}

export const EFFECT_SECONDS = 1.4;

export const effects: Effect[] = [];

export function showEffect(character: Character, icon: IconName): void {
  const [x, y] = getPosition(character);
  effects.push({ icon, x, y, createdAt: clock.now });
}

export function removeOldEffects(): void {
  while (effects.length && clock.now - effects[0].createdAt > EFFECT_SECONDS) {
    effects.shift();
  }
}

export function removeAllEffects(): void {
  effects.length = 0;
}
