import { STANDING_STILL } from '../avatar/avatarParts';
import { getAvatarSprites } from '../avatar/avatarSprites';
import { HAIR_STYLES, LOOK_COLOUR_KEYS, LOOK_COLOURS, type LookColour } from '../avatar/looks';
import { createRandomName, FIRST_NAMES, LAST_NAMES } from '../chat/names';
import { getContext } from '../drawing/canvas';
import { pickRandom, randomBelow } from '../random';
import { saveGame } from '../save';
import { player } from '../world/characters';
import { getElement, setPressed } from './elements';

const lookPreview = getElement<HTMLCanvasElement>('lookPreview');
const firstNameSelect = getElement<HTMLSelectElement>('firstNameSelect');
const lastNameSelect = getElement<HTMLSelectElement>('lastNameSelect');
const hairStyles = getElement('hairStyles');

const colourContainers: Record<LookColour, HTMLElement> = {
  skin: getElement('skinColours'),
  hair: getElement('hairColours'),
  shirt: getElement('shirtColours'),
  pants: getElement('pantsColours'),
};

let previewFacing = 0;

/** Shows the player's look, and which options are in use. */
export function drawLookPreview(): void {
  const context = getContext(lookPreview);
  context.clearRect(0, 0, lookPreview.width, lookPreview.height);
  context.drawImage(getAvatarSprites(player.look, previewFacing, STANDING_STILL).body.canvas, 0, -4);

  for (const key of LOOK_COLOUR_KEYS) {
    for (const button of colourContainers[key].querySelectorAll('button')) {
      setPressed(button, button.dataset.colour === player.look[key]);
    }
  }

  hairStyles.querySelectorAll('button').forEach((button, i) => setPressed(button, i === player.look.style));
}

function updateLook(): void {
  drawLookPreview();
  saveGame();
}

function createColourButton(key: LookColour, colour: string): HTMLElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'swatch';
  button.dataset.colour = colour;
  button.style.background = colour;
  button.setAttribute('aria-label', `${key} ${colour}`);

  button.onclick = () => {
    player.look[key] = colour;
    updateLook();
  };

  return button;
}

function createHairStyleButton(name: string, index: number): HTMLElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'button';
  button.textContent = name;

  button.onclick = () => {
    player.look.style = index;
    updateLook();
  };

  return button;
}

function showName(): void {
  const [firstName, lastName] = player.name.split(' ');
  firstNameSelect.value = firstName;
  lastNameSelect.value = lastName;
}

function randomiseLook(): void {
  for (const key of LOOK_COLOUR_KEYS) {
    player.look[key] = pickRandom(LOOK_COLOURS[key]);
  }

  player.look.style = randomBelow(HAIR_STYLES.length);
  player.name = createRandomName();
  showName();
  updateLook();
}

function setUpNameSelect(select: HTMLSelectElement, names: string[]): void {
  select.append(...names.map((name) => new Option(name, name)));

  select.onchange = () => {
    player.name = `${firstNameSelect.value} ${lastNameSelect.value}`;
    saveGame();
  };
}

export function setUpWardrobePanel(): void {
  for (const key of LOOK_COLOUR_KEYS) {
    colourContainers[key].append(...LOOK_COLOURS[key].map((colour) => createColourButton(key, colour)));
  }

  hairStyles.append(...HAIR_STYLES.map(createHairStyleButton));
  setUpNameSelect(firstNameSelect, FIRST_NAMES);
  setUpNameSelect(lastNameSelect, LAST_NAMES);
  showName();

  getElement('randomiseButton').onclick = randomiseLook;

  lookPreview.onclick = () => {
    previewFacing = (previewFacing + 1) % 8;
    drawLookPreview();
  };
}
