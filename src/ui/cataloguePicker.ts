import { CATALOGUE } from '../furniture/catalogue';
import type { FurnitureDefinition } from '../furniture/definition';
import { isUnlocked } from '../unlocks';
import { FURNITURE_CATEGORIES, setUpCatalogueBrowser } from './catalogueBrowser';
import { getElement, setPressed } from './elements';
import { createLateThumbnail } from './thumbnails';

const itemButtons = new Map<string, HTMLElement>();
let pressedItem: string | null = null;
let pickItem: (id: string) => void = () => {};

/** Shows the items that the player can place. Needed after one is unlocked. */
export let showItems: () => void = () => {};

function createItemButton(definition: FurnitureDefinition): HTMLElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.append(createLateThumbnail(definition), definition.name);
  button.onclick = () => pickItem(definition.id);
  setPressed(button, definition.id === pressedItem);

  return button;
}

function getItemButton(definition: FurnitureDefinition): HTMLElement {
  const button = itemButtons.get(definition.id) ?? createItemButton(definition);
  itemButtons.set(definition.id, button);

  return button;
}

/** Shows which item is being placed. */
export function setPressedItem(id: string | null): void {
  pressedItem = id;
  itemButtons.forEach((button, buttonId) => setPressed(button, buttonId === id));
}

/** Fills the catalogue. Calls back with the id of an item when the player picks it. */
export function setUpCataloguePicker(onPick: (id: string) => void): void {
  pickItem = onPick;

  showItems = setUpCatalogueBrowser(getElement('buildPanel'), {
    categories: FURNITURE_CATEGORIES,
    getCategoryId: ({ category }) => category,
    listItems: () => Object.values(CATALOGUE).filter(isUnlocked),
    getItemButton,
  });
}
