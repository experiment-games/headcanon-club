import type { FurnitureDefinition } from '../furniture/definition';
import { saveGame } from '../save';
import { playBlip, playErrorBlip } from '../sound';
import { canUnlock, createWalletSave, getCoins, getUnlockPrice, isUnlocked, listUnlockables, unlock } from '../unlocks';
import { setUpCatalogueBrowser } from './catalogueBrowser';
import { showItems } from './cataloguePicker';
import { createIcon, getElement } from './elements';
import { createThumbnail } from './thumbnails';
import { uiState } from './uiState';

interface UnlockButton {
  button: HTMLButtonElement;
  status: HTMLElement;
}

const coinCount = getElement('coinCount');
const unlockButtons = new Map<FurnitureDefinition, UnlockButton>();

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
    showItems();
    saveGame();
  }
}

function updateButton({ button, status }: UnlockButton, definition: FurnitureDefinition): void {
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

function createUnlockButton(definition: FurnitureDefinition): UnlockButton {
  const button = document.createElement('button');
  const status = document.createElement('span');
  button.type = 'button';
  button.append(createThumbnail(definition), status);
  button.onclick = () => clickItem(definition);

  return { button, status };
}

export function setUpUnlockShop(): void {
  for (const definition of listUnlockables()) {
    unlockButtons.set(definition, createUnlockButton(definition));
  }

  setUpCatalogueBrowser(getElement('unlockPanel'), {
    listItems: listUnlockables,
    getItemButton: (definition) => unlockButtons.get(definition)!.button,
  });
}
