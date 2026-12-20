import { texts } from '../languages/texts';
import { showEffect } from '../play/effects';
import { play } from '../play/playState';
import { hunt, isPlaceShown, TREASURE_MAPS } from '../play/treasureMaps';
import { createTreasureMapPicture } from '../rendering/treasureMapPicture';
import { playErrorBlip, playSlide, unlockAudio } from '../sound';
import { digging, startDigging } from '../treasure/digging';
import type { TreasureMap } from '../treasure/treasureMap';
import { player } from '../world/characters';
import { findPublicRoom } from '../world/publicRooms';
import { room } from '../world/state';
import { createIcon, getElement, setPressed } from './elements';
import { getHeldThing } from './hand';
import { celebratePrize, createPrizePicture } from './prize';

// The map that the player follows, with a button to dig. The map can be made small, to see more of the place.

const PRIZE_SIZE = { width: 60, height: 46 };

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

/** The map, with the icon of its place in a corner if the player may know that. */
function showMap(map: TreasureMap): void {
  const place = isPlaceShown() ? findPublicRoom(map.room) : undefined;
  mapButton.replaceChildren(createTreasureMapPicture(map), ...(place ? [createIcon(place.icon)] : []));
  mapButton.title = place?.name ?? texts.menus.treasureMap;
  mapButton.setAttribute('aria-label', mapButton.title);
  prize.replaceChildren(hunt.prize ? createPrizePicture(hunt.prize, PRIZE_SIZE) : createIcon('coin'));
  prize.title = hunt.prize?.name ?? texts.menus.aCoin;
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

    if (found.prize) {
      celebratePrize(found.prize);
    }
  }
}

export function setUpTreasure(): void {
  digButton.prepend(createIcon('shovel'));
  digButton.onclick = digHere;
  setPressed(mapButton, false);

  mapButton.onclick = () => setPressed(mapButton, mapButton.getAttribute('aria-pressed') !== 'true');
}
