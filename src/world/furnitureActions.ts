import { askParrot } from '../chat/parrots';
import { CATALOGUE } from '../furniture/catalogue';
import type { FurnitureContext } from '../furniture/definition';
import { getCoveredTiles } from '../furniture/geometry';
import { throwConfetti } from '../rendering/confetti';
import { blowBubbles } from '../rendering/soapBubbles';
import type { Character, Furniture } from '../types';
import { removeWiresOf } from '../wires/wires';
import { vacateFurniture } from './characters';
import { setMusic } from './music';
import { rebuildTileMaps, removeFurniture } from './room';
import { room } from './state';

function createContext(furniture: Furniture): FurnitureContext {
  return {
    furniture,
    room,
    setMusic,
    throwConfetti,
    blowBubbles: () => blowBubbles(furniture),
    askParrot: () => askParrot(furniture),
  };
}

/** Whether someone is walking through something that is open, so that it can't close. */
function isHeldOpen({ type, x, y, rotation, state }: Furniture): boolean {
  const definition = CATALOGUE[type];

  if (definition.openState !== state) {
    return false;
  }

  const tiles = getCoveredTiles(definition, x, y, rotation);
  const places = room.characters.flatMap((character) => [character, character.nextTile ?? character]);

  return places.some((place) => tiles.some((tile) => tile.x === place.x && tile.y === place.y));
}

/** Does what this piece does when clicked. Returns false if that is nothing right now. */
export function useFurniture(furniture: Furniture, user: Character): boolean {
  const { interaction, openState } = CATALOGUE[furniture.type];
  const context = { ...createContext(furniture), user };

  if (!interaction || isHeldOpen(furniture) || interaction.isAvailable?.(context) === false) {
    return false;
  }

  interaction.use(context);

  if (openState !== undefined) {
    rebuildTileMaps();
  }

  return true;
}

/** Removes a piece for good, after getting everyone off it. */
export function discardFurniture(furniture: Furniture): void {
  vacateFurniture(furniture);
  removeFurniture(furniture);
  removeWiresOf(furniture);
  CATALOGUE[furniture.type].onRemove?.(createContext(furniture));
}
