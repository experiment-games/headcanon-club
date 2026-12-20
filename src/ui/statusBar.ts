import { WARDROBE } from '../clothing/wardrobe';
import { DOOR_HEIGHT } from '../config';
import { mixColours } from '../drawing/colour';
import { findActivityAt } from '../play/runActivity';
import { CATALOGUE } from '../furniture/catalogue';
import { getFootprint } from '../furniture/geometry';
import { fillIn, texts } from '../languages/texts';
import { getDarkness, getSky } from '../rendering/sky';
import { getCharacterPosition, toScreen, view } from '../rendering/view';
import { THINGS } from '../things';
import type { Character, Furniture, Point, Vector } from '../types';
import { getFlyingHeight } from '../world/animation';
import { getHeight, player } from '../world/characters';
import { EXIT_NAME, getEntranceName, getEntranceTile } from '../world/doors';
import { findOnFloor } from '../world/room';
import { clock, getHourHere, room } from '../world/state';
import { formatHour } from '../world/timeOfDay';
import { getElement, setPressed, setText } from './elements';
import { isDoorHovered, uiState } from './uiState';

const FRAMES_BETWEEN_UPDATES = 20;

const danceButton = getElement<HTMLButtonElement>('danceButton');
const nameTag = getElement('nameTag');

let framesUntilUpdate = 0;

function updateClock(): void {
  const sky = getSky(getHourHere());
  const topColour = mixColours(sky.top, '#0b091c', 0.7);
  const bottomColour = mixColours(sky.bottom, '#0b091c', 0.72);
  getElement('stage').style.background = `linear-gradient(${topColour},${bottomColour})`;
  setText(getElement('clockText'), formatHour(clock.hour));
  getElement('clockOrb').className = getDarkness(clock.hour) > 0.5 ? 'moon' : '';
}

function describeCharacter({ name, isPlayer, role }: Character): string {
  if (isPlayer) {
    return fillIn(texts.menus.nameOfPlayer, { name });
  }

  return role === 'customer' ? fillIn(texts.menus.nameOfCustomer, { name }) : name;
}

/** What the name tag says, and where it is in the view. */
interface Tag {
  text: string;
  position: Vector;
}

const PLAY_TAG_HEIGHT = 34;

/** The name of the place behind a door or building, at the height of a door. */
function createEntranceTag(text: string, { x, y }: Point): Tag {
  return { text, position: toScreen(x + 0.5, y + 0.5, DOOR_HEIGHT + 4) };
}

/** The name of what a click on a piece starts, above its middle. */
function createPlayTag(text: string, { type, x, y, rotation }: Furniture): Tag {
  const { width, depth } = getFootprint(CATALOGUE[type], rotation);

  return { text, position: toScreen(x + width / 2, y + depth / 2, PLAY_TAG_HEIGHT) };
}

function findTag(): Tag | null {
  const { hoveredItem, hoveredTile } = uiState;
  const character = hoveredItem?.character;
  const furniture = hoveredItem ? hoveredItem.furniture : hoveredTile && findOnFloor(hoveredTile);

  if (character) {
    const [x, y] = getCharacterPosition(character);
    const height = character.kind === 'avatar' ? 48 : getHeight(character);

    return { text: describeCharacter(character), position: [x, y - height - getFlyingHeight(character)] };
  }

  const entranceTile = furniture && getEntranceTile(furniture);

  if (entranceTile) {
    return createEntranceTag(getEntranceName(furniture), entranceTile);
  }

  if (furniture && CATALOGUE[furniture.type].isCauldron) {
    return createPlayTag(texts.menus.cauldron, furniture);
  }

  const thing = furniture && CATALOGUE[furniture.type].givesThing;

  if (thing) {
    return createPlayTag(THINGS[thing].name, furniture);
  }

  const garmentId = furniture && CATALOGUE[furniture.type].givesGarment;

  if (garmentId) {
    return createPlayTag(WARDROBE[garmentId].name, furniture);
  }

  const activity = furniture && findActivityAt(furniture);

  if (activity) {
    return createPlayTag(activity.name, furniture);
  }

  return isDoorHovered() ? createEntranceTag(EXIT_NAME, room.shape.door) : null;
}

function updateNameTag(): void {
  const tag = findTag();
  nameTag.style.display = tag ? 'block' : 'none';

  if (tag) {
    const [x, y] = tag.position;
    setText(nameTag, tag.text);
    nameTag.style.left = `${x * view.scale}px`;
    nameTag.style.top = `${y * view.scale}px`;
  }
}

/** Updates everything on top of the room. Called every frame. */
export function updateStatusBar(): void {
  updateNameTag();
  setPressed(danceButton, player.gesture === 'dance');
  danceButton.disabled = player.seat !== null;

  if (framesUntilUpdate > 0) {
    framesUntilUpdate--;

    return;
  }

  updateClock();
  framesUntilUpdate = FRAMES_BETWEEN_UPDATES - 1;
}
