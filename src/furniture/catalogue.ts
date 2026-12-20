import { getLanguage, texts } from '../languages/texts';
import { CATEGORY_IDS } from './categories';
import type { FurnitureDefinition, ItemDefinition } from './definition';

const ITEM_FILES = import.meta.glob<ItemDefinition>(['./items/*.ts', '!./items/*.test.ts'], {
  eager: true,
  import: 'default',
});

interface ItemTexts {
  name: string;
  searchWords?: string;
  parrot?: string;
}

const ITEM_TEXTS: Record<string, ItemTexts> = texts.furniture;

function getItemId(path: string): string {
  return path.slice(path.lastIndexOf('/') + 1, -'.ts'.length);
}

function compareItems(first: FurnitureDefinition, second: FurnitureDefinition): number {
  return (
    CATEGORY_IDS.indexOf(first.category) - CATEGORY_IDS.indexOf(second.category) ||
    first.name.localeCompare(second.name, getLanguage())
  );
}

/** Adds the texts of an item, which are in the files of the languages. */
function addTexts(id: string, item: ItemDefinition): FurnitureDefinition {
  const { name, searchWords, parrot: parrotName = '' } = ITEM_TEXTS[id];
  const parrot = item.parrot && { ...item.parrot, name: parrotName };

  return { ...item, id, name, searchWords, parrot };
}

/** Whether an item is only for public rooms, and never for players to place. */
export function isScenery({ category }: ItemDefinition): boolean {
  return category === 'scenery';
}

/** Every item, by id and sorted by category. The id is the name of its file in `items/`, and is in saved games. */
export const CATALOGUE: Record<string, FurnitureDefinition> = Object.fromEntries(
  Object.entries(ITEM_FILES)
    .map(([path, item]) => addTexts(getItemId(path), item))
    .sort(compareItems)
    .map((definition) => [definition.id, definition]),
);
