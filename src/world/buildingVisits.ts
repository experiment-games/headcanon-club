import { CATALOGUE } from '../furniture/catalogue';
import { pickRandom } from '../random';
import type { Character, Furniture, Room } from '../types';
import { leapTo, placeAt, removeCharacter, stepInto, walkTo } from './characters';
import { getBoardingTile, getEntranceTile, getExitFacing, isWayOut } from './doors';
import { clock, room } from './state';

/** A bot that has gone into a building. It comes out of the same door again, or back in the same boat. */
interface Visit {
  guest: Character;
  /** The place outside where the building stands. */
  place: Room;
  building: Furniture;
  endsAt: number;
}

const MINIMUM_VISIT_SECONDS = 6;
const EXTRA_VISIT_SECONDS = 14;

const visits: Visit[] = [];

function goInside(guest: Character, building: Furniture): void {
  removeCharacter(guest);
  visits.push({
    guest,
    place: room,
    building,
    endsAt: clock.now + MINIMUM_VISIT_SECONDS + Math.random() * EXTRA_VISIT_SECONDS,
  });
}

/** The buildings in the current room that a bot can go into. What lifts people up has space for a single one: the player. */
export function listBuildings(): Furniture[] {
  return room.furniture.filter((furniture) => {
    const { entrance, liftSteps } = CATALOGUE[furniture.type];

    return entrance && !liftSteps && !isWayOut(furniture);
  });
}

/** Sends a bot to one of the buildings around it. */
export function visitBuilding(guest: Character): void {
  const building = pickRandom(listBuildings());
  const tile = getEntranceTile(building);

  if (tile) {
    const boardingTile = getBoardingTile(building);
    const leave = () => goInside(guest, building);
    walkTo(guest, tile.x, tile.y, {
      onArrive: boardingTile ? () => stepInto(guest, boardingTile, leave) : leave,
    });
  }
}

/** Lets bots out of the buildings again. Nobody moves while the player is in another room. */
export function updateVisits(): void {
  const endedVisits = visits.filter(({ place, endsAt }) => place === room && clock.now >= endsAt);

  for (const visit of endedVisits) {
    const { guest, building } = visit;
    const tile = getEntranceTile(building) ?? room.shape.door;
    const boardingTile = getBoardingTile(building);
    placeAt(guest, boardingTile ?? tile, getExitFacing(building));

    if (boardingTile) {
      leapTo(guest, tile);
    }

    guest.thinkDelay = 1;
    room.characters.push(guest);
    visits.splice(visits.indexOf(visit), 1);
  }
}
