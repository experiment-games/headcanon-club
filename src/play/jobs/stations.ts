import { CATALOGUE } from '../../furniture/catalogue';
import type { Point, Room, Spot, WallSpan } from '../../types';
import { findPath } from '../../world/pathfinding';
import { addFurniture, canPlace, removeFurniture } from '../../world/room';
import { room } from '../../world/state';
import type { JobDefinition } from './definition';

/** The tiles along a wall, with the rotation that looks away from it. */
function listSpotsAlong({ side, position, start, end }: WallSpan): Spot[] {
  return Array.from({ length: end - start }, (_value, i) =>
    side === 'left' ? { x: position, y: start + i, rotation: 0 } : { x: start + i, y: position, rotation: 1 },
  );
}

/** The tiles along the walls, starting near the door but not right next to it. */
function listWallSpots(): Spot[] {
  const { walls, door } = room.shape;
  const getDistance = ({ x, y }: Point) => Math.hypot(x - door.x, y - door.y);

  return walls
    .flatMap(listSpotsAlong)
    .filter((spot) => getDistance(spot) > 1)
    .sort((first, second) => getDistance(first) - getDistance(second));
}

/** Whether everyone can still be reached from the door. */
function isEveryoneReachable(): boolean {
  const { door } = room.shape;

  return room.characters.every((character) => {
    const end = findPath(door, character)?.at(-1) ?? door;

    return Math.hypot(end.x - character.x, end.y - character.y) < 1.5;
  });
}

function placeStation(type: string): void {
  // A bar counter is the natural place for anything that has one built in.
  const counter = room.furniture.find((furniture) => furniture.type === 'counter');

  if (counter && CATALOGUE[type].isCounter) {
    removeFurniture(counter);
    addFurniture(type, counter.x, counter.y, counter.rotation);

    return;
  }

  for (const { x, y, rotation } of listWallSpots()) {
    if (canPlace(CATALOGUE[type], x, y, rotation)) {
      const station = addFurniture(type, x, y, rotation);

      if (isEveryoneReachable()) {
        return;
      }

      removeFurniture(station);
    }
  }
}

/** Everything that has to be in the room to do a job. */
export function getStationTypes({ products, kitchen }: JobDefinition): string[] {
  return [...new Set([...(kitchen?.stationTypes ?? []), ...products.map(({ stationType }) => stationType)])];
}

function hasStation({ furniture }: Room, stationType: string): boolean {
  return furniture.some(({ type }) => type === stationType);
}

export function hasAllStations(candidate: Room, job: JobDefinition): boolean {
  return getStationTypes(job).every((stationType) => hasStation(candidate, stationType));
}

/** Adds the workstations that the room doesn't have yet. */
export function placeMissingStations(job: JobDefinition): void {
  for (const stationType of getStationTypes(job)) {
    if (!hasStation(room, stationType)) {
      placeStation(stationType);
    }
  }
}
