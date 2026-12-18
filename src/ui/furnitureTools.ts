import type { IconName } from '../drawing/icons';
import { CATALOGUE } from '../furniture/catalogue';
import { getOutlineTop } from '../rendering/selection';
import { view } from '../rendering/view';
import { moveSelected, removeSelected, rotate } from './buildPanel';
import { createIcon, getElement } from './elements';
import { uiState } from './uiState';

/** Space to keep free between the tools and the edges of the stage, in CSS pixels. */
const MARGIN = 4;

const furnitureTools = getElement('furnitureTools');
const rotateButton = getElement('rotateButton');

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.max(minimum, Math.min(maximum, value));
}

/** Keeps the tools attached to the outline of the selected piece. Called every frame. */
export function updateFurnitureTools(): void {
  const { selectedFurniture } = uiState;
  furnitureTools.classList.toggle('visible', selectedFurniture !== null);

  if (!selectedFurniture) {
    return;
  }

  const { name, isOnWall } = CATALOGUE[selectedFurniture.type];
  furnitureTools.setAttribute('aria-label', name);
  rotateButton.style.display = isOnWall ? 'none' : '';

  const [x, y] = getOutlineTop(selectedFurniture);
  const { offsetWidth, offsetHeight } = furnitureTools;
  const maximumLeft = view.width * view.scale - offsetWidth - MARGIN;
  const left = clamp(x * view.scale - offsetWidth / 2, MARGIN, maximumLeft);
  const top = Math.max(MARGIN, y * view.scale - offsetHeight);
  furnitureTools.style.left = `${Math.round(left)}px`;
  furnitureTools.style.top = `${Math.round(top)}px`;
}

function setUpTool(button: HTMLElement, icon: IconName, onClick: () => void): void {
  button.append(createIcon(icon));
  button.onclick = onClick;
}

export function setUpFurnitureTools(): void {
  setUpTool(rotateButton, 'rotate', rotate);
  setUpTool(getElement('moveButton'), 'move', moveSelected);
  setUpTool(getElement('removeButton'), 'remove', removeSelected);
}
