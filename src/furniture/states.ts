import type { ItemDefinition, Surroundings } from './definition';

export function getInitialState({ initialState = 0 }: ItemDefinition): number {
  return initialState;
}

/** Whether a piece of this item can be in a state. */
export function isValidState({ stateCount = 1 }: ItemDefinition, state: number): boolean {
  return Number.isInteger(state) && state >= 0 && state < stateCount;
}

/** Which version of an item to draw. */
export function getVariant(definition: ItemDefinition, state: number, surroundings: Surroundings): number {
  return definition.getVariant?.(state, surroundings) ?? state;
}
