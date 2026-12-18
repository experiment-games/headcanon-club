import { roomCanvas } from '../rendering/canvases';
import { isOwnRoom } from '../world/rooms';
import { room } from '../world/state';
import { deselect, updateBuildPanel } from './buildPanel';
import { getElement, setPressed } from './elements';
import { showRooms } from './roomsPanel';
import { type Mode, uiState } from './uiState';
import { drawLookPreview } from './wardrobePanel';

const buildButton = getElement('buildButton');
const wardrobeButton = getElement('wardrobeButton');
const workButton = getElement('workButton');
const roomsButton = getElement('roomsButton');

/** Opens the panel for a mode, or closes it for null. */
export function setMode(mode: Mode): void {
  if (uiState.mode === 'build') {
    deselect();
  }

  uiState.mode = mode;
  getElement('sidePanel').classList.toggle('open', mode !== null);
  getElement('buildPanel').style.display = mode === 'build' ? 'contents' : 'none';
  getElement('wardrobePanel').style.display = mode === 'wardrobe' ? 'contents' : 'none';
  getElement('workPanel').style.display = mode === 'work' ? 'contents' : 'none';
  getElement('roomsPanel').style.display = mode === 'rooms' ? 'contents' : 'none';
  buildButton.style.display = isOwnRoom(room) ? '' : 'none';
  setPressed(buildButton, mode === 'build');
  setPressed(wardrobeButton, mode === 'wardrobe');
  setPressed(workButton, mode === 'work');
  setPressed(roomsButton, mode === 'rooms');
  roomCanvas.classList.toggle('walk', mode !== 'build');
  updateBuildPanel();

  if (mode === 'wardrobe') {
    drawLookPreview();
  } else if (mode === 'rooms') {
    showRooms(() => setMode(null));
  }
}

/** Opens a mode, or closes it if it was open already. Only the player's own rooms have a build mode. */
export function toggleMode(mode: Mode): void {
  if (mode === 'build' && !isOwnRoom(room)) {
    return;
  }

  setMode(uiState.mode === mode ? null : mode);
}

export function setUpSidePanel(): void {
  buildButton.onclick = () => toggleMode('build');
  wardrobeButton.onclick = () => toggleMode('wardrobe');
  workButton.onclick = () => toggleMode('work');
  roomsButton.onclick = () => toggleMode('rooms');
  getElement('closeBuildButton').onclick = () => setMode(null);
  getElement('closeWardrobeButton').onclick = () => setMode(null);
  getElement('closeWorkButton').onclick = () => setMode(null);
}
