import { CATALOGUE } from '../furniture/catalogue';
import { showEffect } from '../play/effects';
import { playBlip, playSlide } from '../sound';
import type { Destination, Furniture, WallPoint } from '../types';
import { leapTo, player, stepInto, walkTo } from '../world/characters';
import { findRoomBehind, getBoardingTile, getEntranceTile, getExit, getExitFacing, isWayOut } from '../world/doors';
import { landNow } from '../world/flying';
import { getTopState, startRide } from '../world/lifts';
import { isDoorAt } from '../world/room';
import { room } from '../world/state';
import { findTeleporterExit, getTeleporterFront } from '../world/teleporters';
import { travel } from './enterRoom';
import { showGuesthouse } from './mapPanel';
import { setMode } from './sidePanel';
import { uiState } from './uiState';

// Everything that the player can walk through to get somewhere else: doors, buildings, gates, boats, trains, a crane and
// teleporters.

/** Takes the player along, and updates the open panel, because it can be different in the other room. */
function goTo(destination: Destination): void {
  travel(destination);
  setMode(uiState.mode);
}

function leaveRoom(): void {
  playBlip(330, 0.08);
  goTo(getExit(room));
}

/** Goes into a building, or through a gate to the place on its other side. */
function useEntrance(entrance: Furniture): void {
  if (isWayOut(entrance)) {
    leaveRoom();

    return;
  }

  const wayIn = getWayIn(entrance);

  if (wayIn) {
    playBlip(440, 0.08);
    goTo(wayIn);
  } else {
    setMode('map');
    showGuesthouse(() => setMode(null));
  }
}

/**
 * Takes the player to the same boat, train or crane at the other end, and lets them step out of it. That is a leap, because
 * nobody can walk through what they stand in.
 */
function sail(boat: Furniture): void {
  const destination = isWayOut(boat) ? getExit(room) : getWayIn(boat);
  const otherBoat = destination?.room.furniture.find(({ type }) => type === boat.type);

  if (!destination || !otherBoat) {
    return;
  }

  const getOut = () => leapTo(player, destination.tile);

  // The player can have gone somewhere else with the map.
  const getOutOfLift = () => {
    if (isInLift(otherBoat)) {
      getOut();
    }
  };

  playSlide(330, 440, 0.4);
  goTo({ room: destination.room, tile: getBoardingTile(otherBoat)!, facing: getExitFacing(otherBoat) });

  if (isLift(boat)) {
    boat.state = 0;
    otherBoat.state = getTopState(otherBoat);
    player.animation.lift = CATALOGUE[otherBoat.type].liftSteps!.at(-1)!;
    startRide(otherBoat, false, getOutOfLift);
  } else {
    getOut();
  }
}

function isLift({ type }: Furniture): boolean {
  return CATALOGUE[type].liftSteps !== undefined;
}

function isInLift(lift: Furniture): boolean {
  const tile = getBoardingTile(lift)!;

  return room.furniture.includes(lift) && player.x === tile.x && player.y === tile.y;
}

/** Takes the player up in something that lifts people, and then to the other end. */
function goUpIn(lift: Furniture): void {
  playSlide(170, 420, 1.3, 0.08);

  startRide(lift, true, () => {
    if (isInLift(lift)) {
      sail(lift);
    } else {
      lift.state = 0;
    }
  });
}

function getWayIn(entrance: Furniture): Destination | null {
  const roomBehind = findRoomBehind(entrance);

  return roomBehind && { room: roomBehind, tile: roomBehind.shape.door };
}

/** Goes through the door of a building or gate, or steps into a boat or a train. */
function enter(entrance: Furniture): void {
  const boardingTile = getBoardingTile(entrance);

  if (boardingTile) {
    const ride = isLift(entrance) ? goUpIn : sail;
    landNow(player);
    stepInto(player, boardingTile, () => ride(entrance));
  } else {
    useEntrance(entrance);
  }
}

/** Takes the player from inside one teleporter to the next, and lets them step out of it. */
function teleport(teleporter: Furniture): void {
  const exit = findTeleporterExit(teleporter);

  if (!exit) {
    return;
  }

  const { x, y, rotation } = exit.furniture;
  const front = getTeleporterFront(exit.furniture);
  playBlip(660, 0.08);
  goTo({ room: exit.room, tile: { x, y }, facing: rotation * 2 });
  showEffect(player, 'star');
  walkTo(player, front.x, front.y);
  setTimeout(() => playBlip(990, 0.12), 90);
}

function enterTeleporter(teleporter: Furniture): void {
  const front = getTeleporterFront(teleporter);

  // The player stops somewhere else if the front can't be reached.
  if (player.x === front.x && player.y === front.y && room.furniture.includes(teleporter)) {
    landNow(player);
    stepInto(player, teleporter, () => teleport(teleporter));
  }
}

/** Walks to a building, gate, boat or teleporter and goes through it. Returns false if this piece is something else. */
export function goThroughFurniture(furniture: Furniture): boolean {
  const entranceTile = getEntranceTile(furniture);

  if (entranceTile) {
    return walkTo(player, entranceTile.x, entranceTile.y, { onArrive: () => enter(furniture) });
  }

  if (CATALOGUE[furniture.type].isTeleporter) {
    const front = getTeleporterFront(furniture);

    return walkTo(player, front.x, front.y, { onArrive: () => enterTeleporter(furniture) });
  }

  return false;
}

/**
 * Walks to the door of the room and leaves, if that is what was clicked. Furniture can be in the way, but nobody should
 * get stuck in a room, so the player always gets out.
 */
export function goThroughDoor(wallPoint: WallPoint | null): boolean {
  if (!wallPoint || !isDoorAt(wallPoint)) {
    return false;
  }

  const { x, y } = room.shape.door;

  return walkTo(player, x, y, { onArrive: leaveRoom });
}
