import { CATEGORY_IDS } from './categories';
import type { FurnitureDefinition, ItemDefinition } from './definition';

const ITEM_FILES = import.meta.glob<ItemDefinition>(['./items/*.ts', '!./items/*.test.ts'], {
  eager: true,
  import: 'default',
});

function getItemId(path: string): string {
  return path.slice(path.lastIndexOf('/') + 1, -'.ts'.length);
}

function compareItems(first: FurnitureDefinition, second: FurnitureDefinition): number {
  return (
    CATEGORY_IDS.indexOf(first.category) - CATEGORY_IDS.indexOf(second.category) ||
    first.name.localeCompare(second.name, 'en')
  );
}

/** Whether an item is only for public rooms, and never for players to place. */
export function isScenery({ category }: ItemDefinition): boolean {
  return category === 'scenery';
}

/** Every item, by id and sorted by category. The id is the name of its file in `items/`, and is in saved games. */
export const CATALOGUE: Record<string, FurnitureDefinition> = Object.fromEntries(
  Object.entries(ITEM_FILES)
    .map(([path, item]): FurnitureDefinition => ({ ...item, id: getItemId(path) }))
    .sort(compareItems)
    .map((definition) => [definition.id, definition]),
);
