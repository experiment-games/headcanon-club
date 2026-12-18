import type { FurnitureDefinition } from '../furniture/catalogue';
import { saveGame } from '../save';
import { playBlip, playErrorBlip } from '../sound';
import { canUnlock, createWalletSave, getCoins, getUnlockPrice, isUnlocked, listUnlockables, unlock } from '../unlocks';
import { fillCatalogue } from './buildPanel';
import { createIcon, getElement } from './elements';
import { createThumbnail } from './thumbnails';
import { uiState } from './uiState';

interface UnlockButton {
  definition: FurnitureDefinition;
  button: HTMLButtonElement;
  status: HTMLElement;
}

const coinCount = getElement('coinCount');
const unlockItems = getElement('unlockItems');

let unlockButtons: UnlockButton[] = [];

/** The item that was clicked once. Only a second click unlocks it, so that nobody spends coins by accident. */
let chosenItem: FurnitureDefinition | null = null;

let shownState = '';

/** A coin with a number next to it. */
export function createCoins(amount: number): HTMLElement {
  const coins = document.createElement('span');
  coins.className = 'icon-count';
  coins.title = 'Coins';
  coins.append(createIcon('coin'), String(amount));

  return coins;
}

function clickItem(definition: FurnitureDefinition): void {
  if (!canUnlock(definition)) {
    chosenItem = null;
    playErrorBlip();
  } else if (chosenItem !== definition) {
    chosenItem = definition;
    playBlip(620, 0.05);
  } else if (unlock(definition)) {
    chosenItem = null;
    playBlip(990, 0.15);
    fillCatalogue();
    saveGame();
  }
}

function updateButton({ definition, button, status }: UnlockButton): void {
  const { name } = definition;
  const price = getUnlockPrice(definition);
  const isChosen = chosenItem === definition;
  const progress = Math.min(1, getCoins() / price);
  button.disabled = isUnlocked(definition);
  button.classList.toggle('affordable', canUnlock(definition));
  button.classList.toggle('chosen', isChosen);
  button.style.setProperty('--filled', `${button.disabled ? 0 : progress * 100}%`);

  if (button.disabled) {
    button.title = `${name} is unlocked`;
    status.replaceChildren(createIcon('check'));
  } else {
    button.title = `Unlock ${name} for ${price} coins`;
    status.replaceChildren(isChosen ? 'Unlock?' : createCoins(price));
  }

  button.setAttribute('aria-label', button.title);
}

/** Shows the player's coins, and what they can be used for. Called every frame. */
export function updateUnlockShop(): void {
  if (uiState.mode !== 'work') {
    chosenItem = null;
  }

  const newState = JSON.stringify([createWalletSave(), chosenItem?.id]);

  if (newState !== shownState) {
    shownState = newState;
    coinCount.replaceChildren(createCoins(getCoins()));
    unlockButtons.forEach(updateButton);
  }
}

export function setUpUnlockShop(): void {
  unlockButtons = listUnlockables().map((definition) => {
    const button = document.createElement('button');
    const status = document.createElement('span');
    button.type = 'button';
    button.append(createThumbnail(definition), status);
    button.onclick = () => clickItem(definition);

    return { definition, button, status };
  });

  unlockItems.append(...unlockButtons.map(({ button }) => button));
}
