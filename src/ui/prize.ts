import { putOn } from '../avatar/lookParts';
import { isGarment } from '../clothing/wardrobe';
import { texts } from '../languages/texts';
import { throwConfetti } from '../rendering/confetti';
import { playFanfare } from '../sound';
import type { Item } from '../unlocks';
import { player } from '../world/characters';
import { showBigCard } from './bigCard';
import { showItems } from './cataloguePicker';
import { createLookPicture, drawLookPicture } from './lookPicture';
import { createThumbnail } from './thumbnails';
import { wearNow } from './tryOn';

// What the player finds or collects: a picture of it, and a small party once they have it.

interface Size {
  width: number;
  height: number;
}

const CARD_PICTURE_SIZE: Size = { width: 130, height: 110 };

const WEAR_LABEL = texts.menus.wearIt;

/** A picture of furniture, or of the player with the clothing on. */
export function createPrizePicture(item: Item, maximumSize: Size): HTMLElement {
  if (!isGarment(item)) {
    return createThumbnail(item, maximumSize);
  }

  const picture = createLookPicture();
  const scale = Math.min(maximumSize.width / picture.width, maximumSize.height / picture.height);
  drawLookPicture(picture, putOn(player.look, item), item.slot, item.pictureFacing);
  picture.style.width = `${picture.width * scale}px`;
  picture.style.height = `${picture.height * scale}px`;

  return picture;
}

function createWearLabel(): HTMLElement {
  const label = document.createElement('span');
  label.className = 'card-action';
  label.textContent = WEAR_LABEL;

  return label;
}

export function celebratePrize(item: Item): void {
  showItems();
  throwConfetti();
  playFanfare();
  showBigCard({
    picture: createPrizePicture(item, CARD_PICTURE_SIZE),
    title: texts.menus.itIsYours,
    name: item.name,
    ...(isGarment(item) && {
      extra: createWearLabel(),
      action: { label: WEAR_LABEL, run: () => wearNow(item) },
    }),
  });
}
