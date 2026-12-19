import { CATALOGUE } from '../furniture/catalogue';
import { searchItems } from '../furniture/catalogueSearch';
import { CATEGORIES, CATEGORY_IDS, type Category } from '../furniture/categories';
import type { FurnitureDefinition } from '../furniture/definition';
import { createIcon, getChild, setPressed } from './elements';
import { createThumbnail } from './thumbnails';

const CATEGORY_PICTURE_SIZE = { width: 44, height: 30 };

interface CatalogueSource {
  /** Everything that can be found at the moment. */
  listItems: () => FurnitureDefinition[];
  getItemButton: (definition: FurnitureDefinition) => HTMLElement;
}

function createCategoryButton(category: Category | null): HTMLElement {
  const button = document.createElement('button');
  button.type = 'button';

  if (category) {
    const { name, picture } = CATEGORIES[category];
    button.append(createThumbnail(CATALOGUE[picture], CATEGORY_PICTURE_SIZE), name);
  } else {
    button.append(createIcon('asterisk'), 'All');
  }

  return button;
}

/**
 * Lets the player look through items in a panel, by category or with a search. Only has the categories that have
 * something in them from the start. Returns a function that shows the items again, for when they have changed.
 */
export function setUpCatalogueBrowser(panel: HTMLElement, { listItems, getItemButton }: CatalogueSource): () => void {
  const searchField = getChild<HTMLInputElement>(panel, '.search-field');
  const message = getChild(panel, '.catalogue-message');
  const items = getChild(panel, '.catalogue');
  const usedCategories = new Set(listItems().map(({ category }) => category));
  const categoryButtons = new Map<Category | null, HTMLElement>();

  /** A search goes through every category, so picking a category clears the search and the other way around. */
  let chosenCategory: Category | null = null;

  const showItems = () => {
    const shownItems = chosenCategory
      ? listItems().filter(({ category }) => category === chosenCategory)
      : searchItems(listItems(), searchField.value);

    items.replaceChildren(...shownItems.map(getItemButton));
    message.textContent = shownItems.length ? '' : 'Nothing found';
  };

  const chooseCategory = (category: Category | null) => {
    chosenCategory = category;
    categoryButtons.forEach((button, buttonCategory) => setPressed(button, buttonCategory === category));
    showItems();
  };

  for (const category of [null, ...CATEGORY_IDS.filter((id) => usedCategories.has(id))]) {
    const button = createCategoryButton(category);
    categoryButtons.set(category, button);

    button.onclick = () => {
      searchField.value = '';
      chooseCategory(category);
    };
  }

  getChild(panel, '.categories').append(...categoryButtons.values());
  searchField.addEventListener('input', () => chooseCategory(null));
  chooseCategory(null);

  return showItems;
}
