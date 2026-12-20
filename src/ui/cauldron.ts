import { showBotLine } from '../chat/bubbles';
import { CATALOGUE } from '../furniture/catalogue';
import { getCoveredTiles } from '../furniture/geometry';
import { texts } from '../languages/texts';
import {
  addIngredient,
  brew,
  canAdd,
  canStir,
  isCauldron,
  listCircleTiles,
  listInCircle,
  setCauldron,
  stir,
  updateBrew,
} from '../magic/brew';
import { endCharm, getCharm, isFrog, isJingling, removeOldCharms } from '../magic/charms';
import { INGREDIENT_IDS, INGREDIENTS, type IngredientId } from '../magic/ingredients';
import { showEffect } from '../play/effects';
import { isPlaying } from '../play/playState';
import { pickRandom } from '../random';
import { playBlip, playSlide, unlockAudio } from '../sound';
import type { Character, Furniture, Point } from '../types';
import { isStandingStill, player, raiseArms, walkTo } from '../world/characters';
import { getFacing, isPassable } from '../world/pathfinding';
import { room } from '../world/state';
import { createIcon, getElement } from './elements';
import { uiState } from './uiState';

// The player picks what goes into the cauldron, and stirs. Guests close by like to come and stand in the circle too.

/** The item where ingredients come from. Without one in the room, they come from above. */
const SHELF_TYPE = 'jarShelf';

const GUEST_COUNT = 2;
const GUEST_DISTANCE = 9;

/** How long guests wait in the circle for the spell, and how long after it they say something. */
const GUEST_PATIENCE = 14;
const GUEST_LINE_DELAY = 900;

/** The notes of a bell, which sound good in any order. */
const BELL_NOTES = [1047, 1175, 1319, 1568, 1760];

const cauldronBar = getElement('cauldronBar');
const turnBackButton = getElement('turnBackButton');
const ingredientButtons = new Map<IngredientId, HTMLButtonElement>();
const stirButton = document.createElement('button');

/** The last step that each jingling character made a sound for. */
const lastSteps = new WeakMap<Character, Point>();

function isInCircle(character: Character): boolean {
  return brew.cauldron !== null && listInCircle(brew.cauldron).includes(character);
}

function faceCauldron(character: Character, { x, y }: Furniture): void {
  character.facing = getFacing(Math.sign(x - character.x), Math.sign(y - character.y));
}

/** Asks a few guests who have nothing to do to come and stand in the circle. */
function inviteGuests(cauldron: Furniture): void {
  const freeTiles = listCircleTiles(cauldron).filter(
    ({ x, y }) => isPassable(x, y, false) && !room.characters.some((other) => other.x === x && other.y === y),
  );
  const getDistance = ({ x, y }: Point) => Math.hypot(x - cauldron.x, y - cauldron.y);

  const guests = room.characters
    .filter(
      (guest) => guest.kind === 'avatar' && !guest.isPlayer && !guest.role && !guest.seat && isStandingStill(guest),
    )
    .filter((guest) => getDistance(guest) < GUEST_DISTANCE && !listInCircle(cauldron).includes(guest))
    .sort((first, second) => getDistance(first) - getDistance(second))
    .slice(0, GUEST_COUNT);

  for (const guest of guests) {
    const [tile] = freeTiles.splice(Math.floor(Math.random() * freeTiles.length), 1);

    if (tile) {
      walkTo(guest, tile.x, tile.y, { onArrive: () => faceCauldron(guest, cauldron) });
      guest.thinkDelay = GUEST_PATIENCE;
    }
  }
}

/** Walks to a cauldron to put something in it. Returns false if this piece is something else. */
export function goToCauldron(cauldron: Furniture): boolean {
  const definition = CATALOGUE[cauldron.type];

  if (!isCauldron(cauldron) || !definition.useTile || isPlaying()) {
    return false;
  }

  const [tile] = getCoveredTiles(definition, cauldron.x, cauldron.y, cauldron.rotation, [definition.useTile]);

  return walkTo(player, tile.x, tile.y, {
    onArrive() {
      faceCauldron(player, cauldron);

      if (brew.cauldron !== cauldron) {
        setCauldron(cauldron);
        inviteGuests(cauldron);
      }
    },
  });
}

function drop(ingredient: IngredientId): void {
  unlockAudio();
  const { cauldron } = brew;
  const shelf = room.furniture.find(({ type }) => type === SHELF_TYPE);

  if (cauldron && addIngredient(ingredient, shelf ?? cauldron)) {
    playSlide(700, 420, 0.3);
  }
}

function castFromCauldron(): void {
  unlockAudio();

  if (!canStir()) {
    return;
  }

  const charmed = stir();
  raiseArms(player);
  playSlide(220, 880, 0.5);
  setTimeout(() => playSlide(660, 1320, 0.35), 160);

  const guests = charmed.filter((character) => !character.isPlayer);

  if (guests.length) {
    const guest = pickRandom(guests);
    setTimeout(() => showBotLine(guest, isFrog(guest) ? 'frog' : 'charmed'), GUEST_LINE_DELAY);
  }
}

/** Plays a note for every step of who has a bell. */
function jingle(): void {
  for (const character of room.characters) {
    const { nextTile } = character;

    if (nextTile && nextTile !== lastSteps.get(character) && isJingling(character)) {
      lastSteps.set(character, nextTile);
      playBlip(pickRandom(BELL_NOTES), 0.16, character.isPlayer ? 0.05 : 0.02);
      showEffect(character, 'note');
    }
  }
}

/** Shows what can be done, and lets go of the cauldron when the player walks out of the circle. Called every frame. */
export function updateCauldron(): void {
  updateBrew().forEach(() => playBlip(180, 0.12, 0.1));
  removeOldCharms();
  jingle();

  if (brew.cauldron && (!isInCircle(player) || isPlaying() || uiState.mode === 'build')) {
    setCauldron(null);
  }

  cauldronBar.hidden = brew.cauldron === null;
  ingredientButtons.forEach((button, id) => {
    button.disabled = !canAdd(id);
  });
  stirButton.disabled = !canStir();
  turnBackButton.hidden = getCharm(player) === null;
}

export function setUpCauldron(): void {
  for (const id of INGREDIENT_IDS) {
    const { name, icon } = INGREDIENTS[id];
    const button = document.createElement('button');
    button.className = 'button';
    button.title = name;
    button.setAttribute('aria-label', name);
    button.append(createIcon(icon));
    button.onclick = () => drop(id);
    ingredientButtons.set(id, button);
    cauldronBar.append(button);
  }

  stirButton.className = 'button';
  stirButton.id = 'stirButton';
  stirButton.title = texts.menus.stir;
  stirButton.setAttribute('aria-label', stirButton.title);
  stirButton.append(createIcon('spoon'));
  stirButton.onclick = castFromCauldron;
  cauldronBar.append(stirButton);

  turnBackButton.prepend(createIcon('person'));
  turnBackButton.onclick = () => {
    endCharm(player);
    playSlide(880, 330, 0.35);
  };
}
