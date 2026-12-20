import { putOn } from '../avatar/lookParts';
import { isGarment } from '../clothing/wardrobe';
import { fillIn, texts } from '../languages/texts';
import { saveGame } from '../save';
import { playBlip, playErrorBlip } from '../sound';
import {
  canUnlock,
  createWalletSave,
  getCoins,
  getUnlockPrice,
  isUnlocked,
  type Item,
  listUnlockables,
  unlock,
} from '../unlocks';
import { player } from '../world/characters';
import { FURNITURE_CATEGORIES, setUpCatalogueBrowser } from './catalogueBrowser';
import { showItems } from './cataloguePicker';
import { drawWhenSeen } from './drawWhenSeen';
import { createIcon, getElement } from './elements';
import { createLookPicture, drawLookPicture } from './lookPicture';
import { createLateThumbnail } from './thumbnails';
import { uiState } from './uiState';

const CLOTHES_CATEGORY = 'clothes';

interface UnlockButton {
  button: HTMLButtonElement;
  /** Only for clothing. Furniture always looks the same, so its picture takes care of itself. */
  picture: HTMLCanvasElement | null;
  status: HTMLElement;
}

const coinCount = getElement('coinCount');
const unlockButtons = new Map<Item, UnlockButton>();

/** The item that was clicked once. Only a second click unlocks it, so that nobody spends coins by accident. */
let chosenItem: Item | null = null;

let shownState = '';

/** A coin with a number next to it. */
export function createCoins(amount: number): HTMLElement {
  const coins = document.createElement('span');
  coins.className = 'icon-count';
  coins.title = texts.menus.coins;
  coins.append(createIcon('coin'), String(amount));

  return coins;
}

function clickItem(item: Item): void {
  if (!canUnlock(item)) {
    chosenItem = null;
    playErrorBlip();
  } else if (chosenItem !== item) {
    chosenItem = item;
    playBlip(620, 0.05);
  } else if (unlock(item)) {
    chosenItem = null;
    playBlip(990, 0.15);
    showItems();
    saveGame();
  }
}

function updateButton({ button, status }: UnlockButton, item: Item): void {
  const { name } = item;
  const price = getUnlockPrice(item);
  const isChosen = chosenItem === item;
  const progress = Math.min(1, getCoins() / price);
  button.disabled = isUnlocked(item);
  button.classList.toggle('affordable', canUnlock(item));
  button.classList.toggle('chosen', isChosen);
  button.style.setProperty('--filled', `${button.disabled ? 0 : progress * 100}%`);

  if (button.disabled) {
    button.title = fillIn(texts.menus.isUnlocked, { name });
    status.replaceChildren(createIcon('check'));
  } else {
    button.title = fillIn(texts.menus.unlockFor, { name, price });
    status.replaceChildren(isChosen ? texts.menus.reallyUnlock : createCoins(price));
  }

  button.setAttribute('aria-label', button.title);
}

/** Whether the player can still see the item that they clicked, instead of having looked for something else. */
function isChosenItemShown(): boolean {
  return uiState.mode === 'unlock' && chosenItem !== null && unlockButtons.get(chosenItem)!.button.isConnected;
}

/** Shows the player's coins, and what they can be used for. Called every frame. */
export function updateUnlockShop(): void {
  if (!isChosenItemShown()) {
    chosenItem = null;
  }

  const newState = JSON.stringify([createWalletSave(), chosenItem?.id]);

  if (newState !== shownState) {
    shownState = newState;
    coinCount.replaceChildren(createCoins(getCoins()));
    unlockButtons.forEach(updateButton);
  }
}

/** Shows clothing on the player, who may have changed since the last time. */
export function drawUnlockPictures(): void {
  for (const [item, { picture }] of unlockButtons) {
    if (picture && isGarment(item)) {
      drawWhenSeen(picture, () => drawLookPicture(picture, putOn(player.look, item), item.slot, item.pictureFacing));
    }
  }
}

function createUnlockButton(item: Item): UnlockButton {
  const button = document.createElement('button');
  const status = document.createElement('span');
  button.type = 'button';
  let picture: HTMLCanvasElement | null = null;

  if (isGarment(item)) {
    picture = createLookPicture();
    button.append(picture, status);
  } else {
    button.append(createLateThumbnail(item), status);
  }

  button.onclick = () => clickItem(item);

  return { button, picture, status };
}

function createClothesPicture(): HTMLElement {
  const picture = createLookPicture('small');
  drawLookPicture(picture, player.look, 'top');

  return picture;
}

export function setUpUnlockShop(): void {
  for (const item of listUnlockables()) {
    unlockButtons.set(item, createUnlockButton(item));
  }

  setUpCatalogueBrowser(getElement('unlockPanel'), {
    categories: [
      ...FURNITURE_CATEGORIES,
      { id: CLOTHES_CATEGORY, name: texts.menus.clothes, createPicture: createClothesPicture },
    ],
    getCategoryId: (item) => (isGarment(item) ? CLOTHES_CATEGORY : item.category),
    listItems: listUnlockables,
    getItemButton: (item) => unlockButtons.get(item)!.button,
  });
}
