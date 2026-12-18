import { CATALOGUE } from '../furniture/catalogue';
import { searchItems } from '../furniture/catalogueSearch';
import { CATEGORIES, CATEGORY_IDS, type Category } from '../furniture/categories';
import type { FurnitureDefinition } from '../furniture/definition';
import { isUnlocked } from '../unlocks';
import { createIcon, getElement, setPressed } from './elements';
import { createThumbnail } from './thumbnails';

const CATEGORY_PICTURE_SIZE = { width: 44, height: 30 };

const searchField = getElement<HTMLInputElement>('catalogueSearch');
const categoryButtons = getElement('catalogueCategories');
const items = getElement('catalogue');
const message = getElement('catalogueMessage');

/** A search goes through every category, so picking a category clears the search and the other way around. */
let chosenCategory: Category | null = null;

const itemButtons = new Map<string, HTMLElement>();
let pressedItem: string | null = null;
let pickItem: (id: string) => void = () => {};

function createItemButton(definition: FurnitureDefinition): HTMLElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.append(createThumbnail(definition), definition.name);
  button.onclick = () => pickItem(definition.id);
  setPressed(button, definition.id === pressedItem);

  return button;
}

function getItemButton(definition: FurnitureDefinition): HTMLElement {
  const button = itemButtons.get(definition.id) ?? createItemButton(definition);
  itemButtons.set(definition.id, button);

  return button;
}

function listShownItems(): FurnitureDefinition[] {
  const unlockedItems = Object.values(CATALOGUE).filter(isUnlocked);

  return chosenCategory
    ? unlockedItems.filter(({ category }) => category === chosenCategory)
    : searchItems(unlockedItems, searchField.value);
}

/** Shows the items that the player can place, in the chosen category or for the current search. */
export function showItems(): void {
  const shownItems = listShownItems();
  items.replaceChildren(...shownItems.map(getItemButton));
  message.textContent = shownItems.length ? '' : 'Nothing found';
}

/** Shows which item is being placed. */
export function setPressedItem(id: string | null): void {
  pressedItem = id;
  itemButtons.forEach((button, buttonId) => setPressed(button, buttonId === id));
}

function chooseCategory(category: Category | null): void {
  chosenCategory = category;

  for (const button of categoryButtons.querySelectorAll('button')) {
    setPressed(button, button.dataset.category === (category ?? ''));
  }

  showItems();
}

function createCategoryButton(category: Category | null): HTMLElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.category = category ?? '';

  if (category) {
    const { name, picture } = CATEGORIES[category];
    button.append(createThumbnail(CATALOGUE[picture], CATEGORY_PICTURE_SIZE), name);
  } else {
    button.append(createIcon('asterisk'), 'All');
  }

  button.onclick = () => {
    searchField.value = '';
    chooseCategory(category);
  };

  return button;
}

/** Fills the catalogue. Calls back with the id of an item when the player picks it. */
export function setUpCataloguePicker(onPick: (id: string) => void): void {
  pickItem = onPick;
  categoryButtons.append(...[null, ...CATEGORY_IDS].map(createCategoryButton));
  searchField.addEventListener('input', () => chooseCategory(null));
  chooseCategory(null);
}
