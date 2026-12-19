import { putOn } from '../avatar/lookParts';
import { isGarment } from '../clothing/wardrobe';
import { showEffect } from '../play/effects';
import { play } from '../play/playState';
import { hunt, isPlaceShown, TREASURE_MAPS } from '../play/treasureMaps';
import { throwConfetti } from '../rendering/confetti';
import { createTreasureMapPicture } from '../rendering/treasureMapPicture';
import { playErrorBlip, playFanfare, playSlide, unlockAudio } from '../sound';
import { digging, startDigging } from '../treasure/digging';
import type { TreasureMap } from '../treasure/treasureMap';
import type { Item } from '../unlocks';
import { player } from '../world/characters';
import { findPublicRoom } from '../world/publicRooms';
import { room } from '../world/state';
import { showBigCard } from './bigCard';
import { showItems } from './cataloguePicker';
import { createIcon, getElement, setPressed } from './elements';
import { getHeldThing } from './hand';
import { createLookPicture, drawLookPicture } from './lookPicture';
import { createThumbnail } from './thumbnails';
import { wearNow } from './tryOn';

// The map that the player follows, with a button to dig. The map can be made small, to see more of the place.

const PRIZE_SIZE = { width: 60, height: 46 };
const CARD_PICTURE_SIZE = { width: 130, height: 110 };

const WEAR_LABEL = 'Wear it';

const digBar = getElement('digBar');
const mapButton = getElement('treasureMap');
const prize = getElement('treasurePrize');
const digButton = getElement<HTMLButtonElement>('digHereButton');

let shownMap: TreasureMap | null = null;
let hasPlace = false;

/** When the last treasure was found that had its card. */
let celebratedAt = -1;

function isHunting(): boolean {
  return play.activity === TREASURE_MAPS;
}

/** Digs where the player stands, if they have a shovel and the ground is soft. */
export function digHere(): void {
  if (!isHunting() && (play.activity || getHeldThing() !== 'shovel')) {
    return;
  }

  unlockAudio();

  if (digging.current) {
    return;
  }

  if (startDigging(player)) {
    [0, 420, 840].forEach((delay) => setTimeout(() => playSlide(190, 120, 0.16), delay));
  } else {
    showEffect(player, 'puff');
    playErrorBlip();
  }
}

/** A picture of furniture, or of the player with the clothing on. */
function createPrizePicture(item: Item, maximumSize: typeof PRIZE_SIZE): HTMLElement {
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

/** The map, with the icon of its place in a corner if the player may know that. */
function showMap(map: TreasureMap): void {
  const place = isPlaceShown() ? findPublicRoom(map.room) : undefined;
  mapButton.replaceChildren(createTreasureMapPicture(map), ...(place ? [createIcon(place.icon)] : []));
  mapButton.title = place?.name ?? 'Treasure map';
  mapButton.setAttribute('aria-label', mapButton.title);
  prize.replaceChildren(hunt.prize ? createPrizePicture(hunt.prize, PRIZE_SIZE) : createIcon('coin'));
  prize.title = hunt.prize?.name ?? 'A coin';
}

function createWearLabel(): HTMLElement {
  const label = document.createElement('span');
  label.className = 'card-action';
  label.textContent = WEAR_LABEL;

  return label;
}

function celebrate({ prize: found }: NonNullable<typeof hunt.found>): void {
  if (!found) {
    return;
  }

  showItems();
  throwConfetti();
  playFanfare();
  showBigCard({
    picture: createPrizePicture(found, CARD_PICTURE_SIZE),
    title: 'It is yours!',
    name: found.name,
    ...(isGarment(found) && {
      extra: createWearLabel(),
      action: { label: WEAR_LABEL, run: () => wearNow(found) },
    }),
  });
}

/** Called every frame. */
export function updateTreasure(): void {
  const { map, found } = hunt;
  digBar.hidden = !isHunting() || !map;
  digButton.disabled = digging.current !== null || found !== null || !room.shape.isOutdoors;

  if (map && (map !== shownMap || isPlaceShown() !== hasPlace)) {
    showMap(map);
  }

  shownMap = map;
  hasPlace = isPlaceShown();

  if (found && found.at !== celebratedAt) {
    celebratedAt = found.at;
    celebrate(found);
  }
}

export function setUpTreasure(): void {
  digButton.prepend(createIcon('shovel'));
  digButton.onclick = digHere;
  setPressed(mapButton, false);

  mapButton.onclick = () => setPressed(mapButton, mapButton.getAttribute('aria-pressed') !== 'true');
}
