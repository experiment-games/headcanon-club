import type { IconName } from '../drawing/icons';
import { roomCanvas } from '../rendering/canvases';
import { isOwnRoom } from '../world/rooms';
import { room } from '../world/state';
import { deselect, updateBuildPanel } from './buildPanel';
import { createIcon, getElement, setPressed } from './elements';
import { showRooms } from './roomsPanel';
import { type Mode, uiState } from './uiState';
import { drawLookPreview } from './wardrobePanel';

/** The modes that have a panel, with the icon on their button. */
const MODE_ICONS: Record<NonNullable<Mode>, IconName> = {
  build: 'hammer',
  wardrobe: 'shirt',
  work: 'briefcase',
  unlock: 'padlock',
  rooms: 'house',
};

const MODES = Object.keys(MODE_ICONS) as NonNullable<Mode>[];

function getModeButton(mode: NonNullable<Mode>): HTMLElement {
  return getElement(`${mode}Button`);
}

/** Opens the panel for a mode, or closes it for null. */
export function setMode(mode: Mode): void {
  if (uiState.mode === 'build') {
    deselect();
  }

  uiState.mode = mode;
  getElement('sidePanel').classList.toggle('open', mode !== null);

  for (const panelMode of MODES) {
    getElement(`${panelMode}Panel`).style.display = panelMode === mode ? 'contents' : 'none';
    setPressed(getModeButton(panelMode), panelMode === mode);
  }

  getModeButton('build').style.display = isOwnRoom(room) ? '' : 'none';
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
  for (const mode of MODES) {
    const button = getModeButton(mode);
    button.prepend(createIcon(MODE_ICONS[mode]));
    button.onclick = () => toggleMode(mode);
  }

  for (const closeButton of ['closeBuildButton', 'closeWardrobeButton', 'closeWorkButton', 'closeUnlockButton']) {
    getElement(closeButton).onclick = () => setMode(null);
  }
}
