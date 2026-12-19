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

export const effects: Effect[] = [];

export function showEffect(target: Character | Furniture, icon: IconName): void {
  if ('path' in target) {
    const [x, y] = getPosition(target);
    effects.push({ icon, x, y, height: getHeight(target), createdAt: clock.now });
  } else {
    effects.push({ icon, ...getMiddle(target), height: FURNITURE_EFFECT_HEIGHT, createdAt: clock.now });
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
