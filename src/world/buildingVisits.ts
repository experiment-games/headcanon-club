import { CATALOGUE } from '../furniture/catalogue';
import { pickRandom } from '../random';
import type { Character, Furniture } from '../types';
import { placeAt, removeCharacter, walkTo } from './characters';
import { getEntranceTile } from './doors';
import { clock, grounds, room } from './state';

/** A bot of the grounds that has gone into a building. It comes out of the same door again. */
interface Visit {
  guest: Character;
  building: Furniture;
  endsAt: number;
}

const MINIMUM_VISIT_SECONDS = 6;
const EXTRA_VISIT_SECONDS = 14;

const visits: Visit[] = [];

function goInside(guest: Character, building: Furniture): void {
  removeCharacter(guest);
  visits.push({ guest, building, endsAt: clock.now + MINIMUM_VISIT_SECONDS + Math.random() * EXTRA_VISIT_SECONDS });
}

/** Sends a bot on the grounds to a building. */
export function visitBuilding(guest: Character): void {
  const building = pickRandom(grounds.furniture.filter(({ type }) => CATALOGUE[type].entrance));
  const tile = getEntranceTile(building);

  if (tile) {
    walkTo(guest, tile.x, tile.y, { onArrive: () => goInside(guest, building) });
  }
}

/** Lets bots out of the buildings again. Nobody moves while the player is in another room. */
export function updateVisits(): void {
  if (room !== grounds) {
    return;
  }

  const endedVisits = visits.filter(({ endsAt }) => clock.now >= endsAt);

  for (const visit of endedVisits) {
    const { guest, building } = visit;
    placeAt(guest, getEntranceTile(building) ?? grounds.shape.door, building.rotation * 2);
    guest.thinkDelay = 1;
    grounds.characters.push(guest);
    visits.splice(visits.indexOf(visit), 1);
  }
}
