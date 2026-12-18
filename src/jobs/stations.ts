import { DOOR, ROOM_DEPTH, ROOM_WIDTH } from '../config';
import { CATALOGUE } from '../furniture/catalogue';
import type { Furniture, Point } from '../types';
import { findPath } from '../world/pathfinding';
import { addFurniture, canPlace, removeFurniture } from '../world/room';
import { characters, room } from '../world/state';
import type { Product } from './definition';
import { work } from './workState';

/** What can be picked up at a piece of furniture, if it is a workstation of the current job. */
export function getStationProduct(furniture: Furniture): Product | undefined {
  return work.job?.products.find((product) => product.stationType === furniture.type);
}

/** Free tiles along the walls, starting near the door but not right next to it. */
function listWallSpots(): (Point & { rotation: number })[] {
  const leftWall = Array.from({ length: ROOM_DEPTH }, (_value, y) => ({ x: 0, y, rotation: 0 }));
  const rightWall = Array.from({ length: ROOM_WIDTH }, (_value, x) => ({ x, y: 0, rotation: 1 }));
  const getDistance = ({ x, y }: Point) => Math.hypot(x - DOOR.x, y - DOOR.y);

  return [...leftWall, ...rightWall]
    .filter((spot) => getDistance(spot) > 1)
    .sort((first, second) => getDistance(first) - getDistance(second));
}

/** Whether everyone can still be reached from the door. */
function isEveryoneReachable(): boolean {
  return characters.every((character) => {
    const end = findPath(DOOR, character)?.at(-1) ?? DOOR;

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

/** Adds the workstations of the current job that the room doesn't have yet. */
export function placeMissingStations(): void {
  for (const { stationType } of work.job?.products ?? []) {
    if (!room.furniture.some((furniture) => furniture.type === stationType)) {
      placeStation(stationType);
    }
  }
}
