import { showEffect } from '../play/effects';
import { play } from '../play/playState';
import { hunt, TREASURE_MAPS } from '../play/treasureMaps';
import { throwConfetti } from '../rendering/confetti';
import { createTreasureMapPicture } from '../rendering/treasureMapPicture';
import { playErrorBlip, playFanfare, playSlide, unlockAudio } from '../sound';
import { digging, startDigging } from '../treasure/digging';
import type { TreasureMap } from '../treasure/treasureMap';
import { player } from '../world/characters';
import { showBigCard } from './bigCard';
import { showItems } from './cataloguePicker';
import { createIcon, getElement, setPressed } from './elements';
import { getHeldThing } from './hand';
import { createThumbnail } from './thumbnails';

// The map that the player follows, with a button to dig. The map can be made small, to see more of the place.

const PRIZE_SIZE = { width: 60, height: 46 };
const CARD_PICTURE_SIZE = { width: 130, height: 110 };

const digBar = getElement('digBar');
const mapButton = getElement('treasureMap');
const prize = getElement('treasurePrize');
const digButton = getElement<HTMLButtonElement>('digHereButton');

let shownMap: TreasureMap | null = null;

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

function showMap(map: TreasureMap): void {
  mapButton.replaceChildren(createTreasureMapPicture(map));
  prize.replaceChildren(hunt.prize ? createThumbnail(hunt.prize, PRIZE_SIZE) : createIcon('coin'));
  prize.title = hunt.prize?.name ?? 'A coin';
}

function celebrate({ prize: found }: NonNullable<typeof hunt.found>): void {
  if (!found) {
    return;
  }

  showItems();
  throwConfetti();
  playFanfare();
  showBigCard({
    picture: createThumbnail(found, CARD_PICTURE_SIZE),
    title: 'It is yours!',
    name: found.name,
  });
}

/** Called every frame. */
export function updateTreasure(): void {
  const { map, found } = hunt;
  digBar.hidden = !isHunting() || !map;
  digButton.disabled = digging.current !== null || found !== null;

  if (map && map !== shownMap) {
    showMap(map);
  }

  shownMap = map;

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
