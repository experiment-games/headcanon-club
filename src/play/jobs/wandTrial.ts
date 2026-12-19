import { getMiddle } from '../../furniture/middle';
import { canEnchant, castSpell, listActiveSpells } from '../../magic/enchantments';
import { SPELL_IDS } from '../../magic/spells';
import { pickRandom } from '../../random';
import { playSlide } from '../../sound';
import type { Character, Furniture } from '../../types';
import { pointWandAt } from '../../world/characters';
import { room } from '../../world/state';

/** How many pieces a customer chooses from: the ones that are closest. */
const NEARBY_COUNT = 5;

/**
 * Has a customer try out a wand on something close by. It is never a workstation, because the player needs those, or a
 * seat with someone in it, because they didn't ask for this.
 */
export function tryWand(customer: Character, stationTypes: string[]): void {
  const getDistance = (furniture: Furniture) => {
    const { x, y } = getMiddle(furniture);

    return Math.hypot(x - customer.x, y - customer.y);
  };

  const nearby = room.furniture
    .filter((furniture) => canEnchant(furniture) && !stationTypes.includes(furniture.type))
    .filter((furniture) => !furniture.occupants.some(Boolean) && !listActiveSpells(furniture).length)
    .sort((first, second) => getDistance(first) - getDistance(second))
    .slice(0, NEARBY_COUNT);

  if (!nearby.length) {
    return;
  }

  const furniture = pickRandom(nearby);
  castSpell(pickRandom(SPELL_IDS), furniture);
  pointWandAt(customer, getMiddle(furniture));
  playSlide(330, 880, 0.35);
}
