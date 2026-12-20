import { CATALOGUE } from '../furniture/catalogue';
import { searchItems } from '../furniture/catalogueSearch';
import { CATEGORIES, CATEGORY_IDS } from '../furniture/categories';
import { texts } from '../languages/texts';
import { createIcon, getChild, setPressed } from './elements';
import { createLateThumbnail } from './thumbnails';

const CATEGORY_PICTURE_SIZE = { width: 44, height: 30 };

export interface BrowserCategory {
  id: string;
  name: string;
  createPicture: () => HTMLElement;
}

export const FURNITURE_CATEGORIES = CATEGORY_IDS.map((id): BrowserCategory => {
  const { name, picture } = CATEGORIES[id];

  return { id, name, createPicture: () => createLateThumbnail(CATALOGUE[picture], CATEGORY_PICTURE_SIZE) };
});

interface CatalogueSource<Item> {
  /** In the order in which they are shown. */
  categories: BrowserCategory[];
  getCategoryId: (item: Item) => string;
  /** Everything that can be found at the moment. */
  listItems: () => Item[];
  getItemButton: (item: Item) => HTMLElement;
}

function createCategoryButton(category: BrowserCategory | null): HTMLElement {
  const button = document.createElement('button');
  button.type = 'button';

  if (category) {
    button.append(category.createPicture(), category.name);
  } else {
    button.append(createIcon('asterisk'), texts.menus.all);
  }

  return button;
}

/**
 * Lets the player look through items in a panel, by category or with a search. Only has the categories that have
 * something in them from the start. Returns a function that shows the items again, for when they have changed.
 */
export function setUpCatalogueBrowser<Item extends { name: string; searchWords?: string }>(
  panel: HTMLElement,
  { categories, getCategoryId, listItems, getItemButton }: CatalogueSource<Item>,
): () => void {
  const searchField = getChild<HTMLInputElement>(panel, '.search-field');
  const message = getChild(panel, '.catalogue-message');
  const items = getChild(panel, '.catalogue');
  const usedCategories = new Set(listItems().map(getCategoryId));
  const categoryButtons = new Map<BrowserCategory | null, HTMLElement>();
  const getCategoryName = (item: Item) => categories.find(({ id }) => id === getCategoryId(item))?.name ?? '';

  /** A search goes through every category, so picking a category clears the search and the other way around. */
  let chosenCategory: BrowserCategory | null = null;

  const showItems = () => {
    const shownItems = chosenCategory
      ? listItems().filter((item) => getCategoryId(item) === chosenCategory?.id)
      : searchItems(listItems(), searchField.value, getCategoryName);

    items.replaceChildren(...shownItems.map(getItemButton));
    message.textContent = shownItems.length ? '' : texts.menus.nothingFound;
  };

  const chooseCategory = (category: BrowserCategory | null) => {
    chosenCategory = category;
    categoryButtons.forEach((button, buttonCategory) => setPressed(button, buttonCategory === category));
    categoryButtons.get(category)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    showItems();
    items.scrollTop = 0;
  };

  for (const category of [null, ...categories.filter(({ id }) => usedCategories.has(id))]) {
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
