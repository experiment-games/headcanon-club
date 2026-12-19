import { removeAllBubbles } from '../chat/bubbles';
import { resizeRoom } from '../rendering/renderRoom';
import { saveGame } from '../save';
import type { Room } from '../types';
import { goToRoom } from '../world/rooms';
import { getElement } from './elements';
import { uiState } from './uiState';

/** Takes the player to another room, and shows it. */
export function enterRoom(newRoom: Room): void {
  goToRoom(newRoom);
  removeAllBubbles();
  Object.assign(uiState, { hoveredTile: null, hoveredWallPoint: null, hoveredItem: null });
  getElement('hint').style.opacity = '0';
  resizeRoom();
  saveGame();
}
