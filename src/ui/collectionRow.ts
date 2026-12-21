import type { Activity } from '../play/activity';
import { collection, findGoal, getProgress, getStepsPerGoal, listCollection, pickGoal } from '../play/collection';
import { saveGame } from '../save';
import { isUnlocked, type Item } from '../unlocks';
import { createIcon, setPressed } from './elements';
import { celebratePrize, createPrizePicture } from './prize';

// What can be collected with an activity, below its levels. The player picks what to go for.

const PICTURE_SIZE = { width: 72, height: 50 };

/** When the last piece was collected that had its card. */
let celebratedAt = -1;

/** Above this many steps, a bar shows how far along it is instead of a dot for every step. */
const MOST_DOTS = 8;

function createBar(done: number, steps: number): HTMLElement {
  const fill = document.createElement('i');
  fill.style.width = `${(done / steps) * 100}%`;

  const bar = document.createElement('span');
  bar.className = 'collect-bar';
  bar.append(fill);

  return bar;
}

/** A dot for every step that it takes, or a bar for many, and a check for what the player has. */
function createProgress(activity: Activity, item: Item, isGoal: boolean): HTMLElement {
  if (isUnlocked(item)) {
    return createIcon('check');
  }

  const done = isGoal ? getProgress(activity) : 0;
  const steps = getStepsPerGoal(activity);

  if (steps > MOST_DOTS) {
    return createBar(done, steps);
  }

  const progress = document.createElement('span');
  progress.className = 'quest-progress';

  for (let i = 0; i < steps; i++) {
    const dot = document.createElement('i');
    dot.classList.toggle('done', i < done);
    progress.append(dot);
  }

  return progress;
}

function createItemCard(activity: Activity, item: Item): HTMLElement {
  const isGoal = findGoal(activity) === item;
  const name = document.createElement('b');
  name.textContent = item.name;

  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'choice-card';
  card.append(createPrizePicture(item, PICTURE_SIZE), name, createProgress(activity, item, isGoal));
  card.onclick = () => {
    pickGoal(activity, item);
    saveGame();
  };

  setPressed(card, isGoal);

  return card;
}

/** Null for an activity without anything to collect. */
export function createCollectionRow(activity: Activity): HTMLElement | null {
  const items = listCollection(activity);

  if (!items.length) {
    return null;
  }

  const row = document.createElement('div');
  row.className = 'choice-grid collection';
  row.append(...items.map((item) => createItemCard(activity, item)));

  return row;
}

/** Shows a card for what the player has just collected. Called every frame. */
export function updateCollection(): void {
  const { found } = collection;

  if (found && found.at !== celebratedAt) {
    celebratedAt = found.at;
    celebratePrize(found.item);
  }
}
