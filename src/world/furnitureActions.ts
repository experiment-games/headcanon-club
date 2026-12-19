import { askParrot } from '../chat/parrots';
import { CATALOGUE } from '../furniture/catalogue';
import type { FurnitureContext } from '../furniture/definition';
import { throwConfetti } from '../rendering/confetti';
import type { Character, Furniture } from '../types';
import { vacateFurniture } from './characters';
import { setMusic } from './music';
import { removeFurniture } from './room';
import { room } from './state';

function createContext(furniture: Furniture): FurnitureContext {
  return { furniture, room, setMusic, throwConfetti, askParrot: () => askParrot(furniture) };
}

/** Does what this piece does when clicked. Returns false if that is nothing right now. */
export function useFurniture(furniture: Furniture, user: Character): boolean {
  const { interaction } = CATALOGUE[furniture.type];
  const context = { ...createContext(furniture), user };

  if (!interaction || interaction.isAvailable?.(context) === false) {
    return false;
  }

  interaction.use(context);

  return true;
}

/** Removes a piece for good, after getting everyone off it. */
export function discardFurniture(furniture: Furniture): void {
  vacateFurniture(furniture);
  removeFurniture(furniture);
  CATALOGUE[furniture.type].onRemove?.(createContext(furniture));
}
