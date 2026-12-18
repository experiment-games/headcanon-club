import { roomCanvas } from '../rendering/canvases';
import { cancelPlacement, updateBuildPanel } from './buildPanel';
import { getElement, setPressed } from './elements';
import { type Mode, uiState } from './uiState';
import { drawLookPreview } from './wardrobePanel';

const buildButton = getElement('buildButton');
const wardrobeButton = getElement('wardrobeButton');
const workButton = getElement('workButton');

/** Opens the panel for a mode, or closes it for null. */
export function setMode(mode: Mode): void {
  if (uiState.mode === 'build') {
    cancelPlacement();
    uiState.selectedFurniture = null;
  }

  uiState.mode = mode;
  getElement('sidePanel').classList.toggle('open', mode !== null);
  getElement('buildPanel').style.display = mode === 'build' ? 'contents' : 'none';
  getElement('wardrobePanel').style.display = mode === 'wardrobe' ? 'contents' : 'none';
  getElement('workPanel').style.display = mode === 'work' ? 'contents' : 'none';
  setPressed(buildButton, mode === 'build');
  setPressed(wardrobeButton, mode === 'wardrobe');
  setPressed(workButton, mode === 'work');
  roomCanvas.classList.toggle('walk', mode !== 'build');
  updateBuildPanel();

  if (mode === 'wardrobe') {
    drawLookPreview();
  }
}

/** Opens a mode, or closes it if it was open already. */
export function toggleMode(mode: Mode): void {
  setMode(uiState.mode === mode ? null : mode);
}

export function setUpSidePanel(): void {
  buildButton.onclick = () => toggleMode('build');
  wardrobeButton.onclick = () => toggleMode('wardrobe');
  workButton.onclick = () => toggleMode('work');
  getElement('closeBuildButton').onclick = () => setMode(null);
  getElement('closeWardrobeButton').onclick = () => setMode(null);
  getElement('closeWorkButton').onclick = () => setMode(null);
}
