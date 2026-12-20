import { createRandomName, MAXIMUM_NAME_LENGTH, tidyPlayerName } from '../chat/names';
import { texts } from '../languages/texts';
import { saveGame } from '../save';
import { player } from '../world/characters';
import {
  type Action,
  closeDialog,
  createBackButton,
  createButton,
  createInput,
  createMainButton,
  createRow,
  createText,
  showDialog,
  showQuestion,
} from './dialog';
import { getElement } from './elements';
import { createLookPicture, drawLookPicture } from './lookPicture';
import { showLook } from './youPanel';

// Where a new player chooses who they are, before they come to the club: first how they look, and then their name. The
// first screen borrows the You panel. Who has no name is new, so someone who stops halfway comes here again, with the
// look that they had.

const youPanel = getElement('youPanel');
const sidePanel = getElement('sidePanel');

export function isNewPlayer(): boolean {
  return !player.name;
}

function showLookScreen(onDone: Action): void {
  const goOn = () => {
    youPanel.hidden = true;
    sidePanel.append(youPanel);
    onDone();
  };

  showDialog(
    'new-look',
    goOn,
    createText('h2', texts.menus.thisIsYou),
    youPanel,
    createRow(createMainButton(texts.menus.next)),
  );
  youPanel.hidden = false;
  showLook();
}

function createPlayerPicture(): HTMLElement {
  const picture = createLookPicture('tall');
  drawLookPicture(picture, player.look, 'body');

  return picture;
}

function createNameInput(name: string): HTMLInputElement {
  const input = createInput(MAXIMUM_NAME_LENGTH);
  input.value = name;
  input.setAttribute('aria-label', texts.menus.name);
  input.enterKeyHint = 'done';

  return input;
}

function showNameScreen(firstName: string, onBack: (name: string) => void, onDone: Action): void {
  const input = createNameInput(firstName);
  const playButton = createMainButton(texts.menus.play);

  const updatePlayButton = () => {
    playButton.disabled = !tidyPlayerName(input.value);
  };

  const makeUpName = () => {
    input.value = createRandomName();
    updatePlayButton();
  };

  const finish = () => {
    player.name = tidyPlayerName(input.value);
    saveGame();
    closeDialog();
    onDone();
  };

  const person = document.createElement('div');
  person.className = 'new-name';
  person.append(createPlayerPicture(), input);
  input.oninput = updatePlayButton;
  updatePlayButton();

  showQuestion(
    texts.menus.chooseAName,
    finish,
    person,
    createRow(
      createBackButton(() => onBack(input.value)),
      createButton(texts.menus.surpriseMe, makeUpName),
      playButton,
    ),
  );
}

/** Lets a new player choose who they are. Needs the You panel to be set up. */
export function showNewPlayer(onDone: Action, name = ''): void {
  showLookScreen(() => showNameScreen(name, (newName) => showNewPlayer(onDone, newName), onDone));
}
