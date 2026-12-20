import type { Garment } from '../clothing/wardrobe';
import type { Activity } from '../play/activity';
import { collection, findGoal, getProgress, listCollection, pickGoal, TASKS_PER_GARMENT } from '../play/collection';
import { saveGame } from '../save';
import { isUnlocked } from '../unlocks';
import { createIcon, setPressed } from './elements';
import { celebratePrize, createPrizePicture } from './prize';

// The clothing that can be collected with an activity, below its levels. The player picks what to go for.

const PICTURE_SIZE = { width: 72, height: 50 };

/** When the last piece was collected that had its card. */
let celebratedAt = -1;

/** A dot for every task that it takes, and a check for what the player has. */
function createProgress(activity: Activity, garment: Garment, isGoal: boolean): HTMLElement {
  if (isUnlocked(garment)) {
    return createIcon('check');
  }

  const done = isGoal ? getProgress(activity) : 0;
  const progress = document.createElement('span');
  progress.className = 'quest-progress';

  for (let i = 0; i < TASKS_PER_GARMENT; i++) {
    const dot = document.createElement('i');
    dot.classList.toggle('done', i < done);
    progress.append(dot);
  }

  return progress;
}

function createGarmentCard(activity: Activity, garment: Garment): HTMLElement {
  const isGoal = findGoal(activity) === garment;
  const name = document.createElement('b');
  name.textContent = garment.name;

  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'choice-card';
  card.append(createPrizePicture(garment, PICTURE_SIZE), name, createProgress(activity, garment, isGoal));
  card.onclick = () => {
    pickGoal(activity, garment);
    saveGame();
  };

  setPressed(card, isGoal);

  return card;
}

/** Null for an activity without clothing. */
export function createCollectionRow(activity: Activity): HTMLElement | null {
  const garments = listCollection(activity);

  if (!garments.length) {
    return null;
  }

  const row = document.createElement('div');
  row.className = 'choice-grid collection';
  row.append(...garments.map((garment) => createGarmentCard(activity, garment)));

  return row;
}

/** Shows a card for what the player has just collected. Called every frame. */
export function updateCollection(): void {
  const { found } = collection;

  if (found && found.at !== celebratedAt) {
    celebratedAt = found.at;
    celebratePrize(found.garment);
  }
}
