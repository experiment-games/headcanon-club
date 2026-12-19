import type { IconName } from '../drawing/icons';
import { play } from '../play/playState';
import { stopActivity } from '../play/runActivity';
import { stopPanning } from '../rendering/camera';
import { roomCanvas } from '../rendering/canvases';
import { isOwnRoom } from '../world/rooms';
import { room } from '../world/state';
import { deselect, updateBuildPanel } from './buildPanel';
import { createIcon, getElement, setPressed } from './elements';
import { showMap } from './mapPanel';
import { showActivities } from './playPanel';
import { showRoomSettings } from './roomPanel';
import { type Mode, uiState } from './uiState';
import { drawUnlockPictures } from './unlockShop';
import { stopMagic } from './wand';
import { showLook } from './youPanel';

/** The modes that have a panel, with the icon on their button. */
const MODE_ICONS: Record<NonNullable<Mode>, IconName> = {
  build: 'hammer',
  room: 'paint',
  you: 'person',
  play: 'gamepad',
  unlock: 'padlock',
  map: 'map',
};

const MODES = Object.keys(MODE_ICONS) as NonNullable<Mode>[];

/** The modes that change a room, which players can only do in rooms of their own. */
const OWN_ROOM_MODES: Mode[] = ['build', 'room'];

function isAvailable(mode: Mode): boolean {
  return !OWN_ROOM_MODES.includes(mode) || isOwnRoom(room);
}

function getModeButton(mode: NonNullable<Mode>): HTMLElement {
  return getElement(`${mode}Button`);
}

/** Opens the panel for a mode, or closes it for null or a mode that the current room doesn't have. */
export function setMode(newMode: Mode): void {
  const mode = isAvailable(newMode) ? newMode : null;

  if (uiState.mode === 'build') {
    deselect();
    stopPanning();
  }

  // Nobody can see what they change in a room that is covered.
  if (OWN_ROOM_MODES.includes(mode) && play.activity?.getCloseUp?.()) {
    stopActivity();
  }

  if (mode === 'build') {
    stopMagic();
  }

  uiState.mode = mode;
  getElement('sidePanel').classList.toggle('open', mode !== null);

  for (const panelMode of MODES) {
    getElement(`${panelMode}Panel`).hidden = panelMode !== mode;
    setPressed(getModeButton(panelMode), panelMode === mode);
    getModeButton(panelMode).style.display = isAvailable(panelMode) ? '' : 'none';
  }

  roomCanvas.classList.toggle('walk', mode !== 'build');
  updateBuildPanel();

  if (mode === 'room') {
    showRoomSettings();
  } else if (mode === 'you') {
    showLook();
  } else if (mode === 'unlock') {
    drawUnlockPictures();
  } else if (mode === 'map') {
    showMap(() => setMode(null));
  } else if (mode === 'play') {
    showActivities();
  }
}

/** Opens a mode, or closes it if it was open already. Does nothing for a mode that the current room doesn't have. */
export function toggleMode(mode: Mode): void {
  if (!isAvailable(mode)) {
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

  for (const closeButton of ['closeBuildButton', 'closeRoomButton', 'closeYouButton', 'closeUnlockButton']) {
    getElement(closeButton).onclick = () => setMode(null);
  }
}
