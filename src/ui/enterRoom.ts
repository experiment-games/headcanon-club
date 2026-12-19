import { removeAllBubbles } from '../chat/bubbles';
import { resizeRoom } from '../rendering/renderRoom';
import { saveGame } from '../save';
import type { Destination, Room } from '../types';
import { travelTo } from '../world/rooms';
import { room } from '../world/state';
import { getElement } from './elements';
import { uiState } from './uiState';

/** Takes the player somewhere, and shows it. */
export function travel(destination: Destination): void {
  const isOtherRoom = destination.room !== room;
  travelTo(destination);

  if (isOtherRoom) {
    removeAllBubbles();
    Object.assign(uiState, { hoveredTile: null, hoveredWallPoint: null, hoveredItem: null });
    getElement('hint').style.opacity = '0';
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
