import { getAvatarSprites } from '../avatar/avatarSprites';
import { BODY_SHAPES } from '../avatar/bodyShapes';
import { HAIR_STYLES, LOOK_COLOURS } from '../avatar/looks';
import { LOOK_PARTS, type LookOption, type LookPart } from '../avatar/lookParts';
import { STANDING_STILL } from '../avatar/posture';
import { createRandomName, FIRST_NAMES, LAST_NAMES } from '../chat/names';
import { createRandomClothes } from '../clothing/wardrobe';
import { getContext } from '../drawing/canvas';
import { pickRandom, randomBelow } from '../random';
import { saveGame } from '../save';
import type { Look } from '../types';
import { isUnlocked } from '../unlocks';
import { player } from '../world/characters';
import { getElement, setPressed } from './elements';
import { createLookPicture, drawLookPicture, type PictureSize } from './lookPicture';

const lookPreview = getElement<HTMLCanvasElement>('lookPreview');
const firstNameSelect = getElement<HTMLSelectElement>('firstNameSelect');
const lastNameSelect = getElement<HTMLSelectElement>('lastNameSelect');
const lookParts = getElement('lookParts');
const lookOptions = getElement('lookOptions');
const lookColours = getElement('lookColours');

let previewFacing = 0;
let chosenPart: LookPart = LOOK_PARTS[0];

/** Update what the buttons show. Buttons stay the same elements, so that the keyboard focus isn't lost. */
const updatePartButtons: (() => void)[] = [];
let updateChoiceButtons: (() => void)[] = [];

/** Shows the player's look, and which options are in use. */
function updateLook(): void {
  const context = getContext(lookPreview);
  context.clearRect(0, 0, lookPreview.width, lookPreview.height);
  context.drawImage(getAvatarSprites(player.look, previewFacing, STANDING_STILL).body.canvas, 0, -4);

  for (const updateButton of [...updatePartButtons, ...updateChoiceButtons]) {
    updateButton();
  }
}

function changeLook(look: Look): void {
  const hadColour = chosenPart.getColour(player.look) !== undefined;
  Object.assign(player.look, look);

  // There is nothing to colour without a hat, for example.
  if (hadColour !== (chosenPart.getColour(look) !== undefined)) {
    showChoices();
  }

  updateLook();
  saveGame();
}

function createPictureButton(name: string, size?: PictureSize): { button: HTMLElement; picture: HTMLCanvasElement } {
  const button = document.createElement('button');
  const picture = createLookPicture(size);
  button.type = 'button';
  button.append(picture);

  if (size === 'tall') {
    button.title = name;
    button.setAttribute('aria-label', name);
  } else {
    button.append(name);
  }

  return { button, picture };
}

/** Shows what the player wears, or an example for a part that is empty. */
function drawPartPicture(picture: HTMLCanvasElement, part: LookPart): void {
  const options = part.listOptions();
  const isEmpty = part.getColour(player.look) === undefined;
  const option = isEmpty ? options[1] : options.find(({ isChosen }) => isChosen(player.look));
  drawLookPicture(picture, isEmpty ? option!.apply(player.look) : player.look, part.id, option?.pictureFacing);
}

function createPartButton(part: LookPart): HTMLElement {
  const { button, picture } = createPictureButton(part.name, 'small');

  button.onclick = () => {
    chosenPart = part;
    showChoices();
    updateLook();
    lookOptions.scrollTop = 0;
    button.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };

  updatePartButtons.push(() => {
    setPressed(button, part === chosenPart);
    drawPartPicture(picture, part);
  });

  return button;
}

function createOptionButton({ name, apply, isChosen, pictureFacing }: LookOption): HTMLElement {
  const { id, showsWholePerson } = chosenPart;
  const { button, picture } = createPictureButton(name, showsWholePerson && 'tall');
  button.onclick = () => changeLook(apply(player.look));

  updateChoiceButtons.push(() => {
    setPressed(button, isChosen(player.look));
    drawLookPicture(picture, apply(player.look), id, pictureFacing);
  });

  return button;
}

function createColourButton({ name, colour }: { name: string; colour: string }): HTMLElement {
  const { getColour, setColour } = chosenPart;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'swatch';
  button.title = name;
  button.setAttribute('aria-label', name);
  button.style.background = colour;
  button.onclick = () => changeLook(setColour(player.look, colour));
  updateChoiceButtons.push(() => setPressed(button, getColour(player.look) === colour));

  return button;
}

/** Fills the panel with everything that the player can pick for the chosen part. */
function showChoices(): void {
  const { listOptions, colours, getColour } = chosenPart;
  const hasColour = getColour(player.look) !== undefined;
  updateChoiceButtons = [];
  lookOptions.replaceChildren(...listOptions().map(createOptionButton));
  lookColours.replaceChildren(...(hasColour ? colours.map(createColourButton) : []));
}

/** Shows how the player looks, with everything that is unlocked by now. */
export function showLook(): void {
  showChoices();
  updateLook();
}

function showName(): void {
  const [firstName, lastName] = player.name.split(' ');
  firstNameSelect.value = firstName;
  lastNameSelect.value = lastName;
}

function randomiseLook(): void {
  player.name = createRandomName();
  showName();

  changeLook({
    body: randomBelow(BODY_SHAPES.length),
    skin: pickRandom(LOOK_COLOURS.skin).colour,
    hair: pickRandom(LOOK_COLOURS.hair).colour,
    style: randomBelow(HAIR_STYLES.length),
    clothes: createRandomClothes(isUnlocked),
  });
}

function setUpNameSelect(select: HTMLSelectElement, names: string[]): void {
  select.append(...names.map((name) => new Option(name, name)));

  select.onchange = () => {
    player.name = `${firstNameSelect.value} ${lastNameSelect.value}`;
    saveGame();
  };
}

export function setUpYouPanel(): void {
  lookParts.append(...LOOK_PARTS.map(createPartButton));
  setUpNameSelect(firstNameSelect, FIRST_NAMES);
  setUpNameSelect(lastNameSelect, LAST_NAMES);
  showName();

  getElement('randomiseButton').onclick = randomiseLook;

  lookPreview.onclick = () => {
    previewFacing = (previewFacing + 1) % 8;
    updateLook();
  };
}
