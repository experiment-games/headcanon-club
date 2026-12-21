import { removeAllBubbles } from '../chat/bubbles';
import { play } from '../play/playState';
import { resizeRoom } from '../rendering/renderRoom';
import { saveGame } from '../save';
import type { Destination, Room } from '../types';
import { travelTo } from '../world/rooms';
import { room } from '../world/state';
import { startTrip } from './travelScreen';
import { uiState } from './uiState';

/** Takes the player somewhere. They are there right away, but only see another room once it is ready. */
export function travel(destination: Destination): void {
  const isOtherRoom = destination.room !== room;

  if (isOtherRoom) {
    startTrip(destination.room);
  }

  travelTo(destination);

  if (isOtherRoom) {
    removeAllBubbles();
    Object.assign(uiState, { hoveredTile: null, hoveredWallPoint: null, hoveredItem: null });
    resizeRoom();
    saveGame();
  }
}

/** Takes the player to the door of a room. Does nothing if they are in it already. */
export function enterRoom(newRoom: Room): void {
  if (newRoom !== room) {
    travel({ room: newRoom, tile: newRoom.shape.door });
  }
}

/** Goes where an activity takes the player, such as into the next room that it made. */
export function takeTrips(): void {
  const { trip } = play;

  if (trip) {
    play.trip = null;
    travel(trip);
  }
}
