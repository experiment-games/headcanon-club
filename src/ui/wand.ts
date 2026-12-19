import { showBotLine } from '../chat/bubbles';
import { CATALOGUE } from '../furniture/catalogue';
import { getFootprint } from '../furniture/geometry';
import { canEnchant, castSpell, removeAllEnchantments, removeOldEnchantments } from '../magic/enchantments';
import { type MagicShape, recogniseShape, SHAPES } from '../magic/shapes';
import { findSpell, SPELL_IDS, type SpellId, SPELLS } from '../magic/spells';
import { wand } from '../magic/wandState';
import { showEffect } from '../play/effects';
import { isPlaying, play } from '../play/playState';
import { findItemAt } from '../rendering/drawList';
import { toScreen } from '../rendering/view';
import { playErrorBlip, playSlide, unlockAudio } from '../sound';
import type { Character, Furniture, Point, Vector } from '../types';
import { player, pointWandAt } from '../world/characters';
import { clock, room } from '../world/state';
import { createIcon, getElement, setPressed } from './elements';
import { uiState } from './uiState';

// The wand of the player. They draw the shape of a spell over a piece of furniture. Who can't draw it picks the spell
// first, and then the piece. Spells only go to things: nobody should have something done to them by someone else.

/** How far next to a piece a line can be, in low-resolution pixels. */
const AIM_DISTANCE = 44;

/** How close a guest has to be to say something about a spell, in tiles. */
const NOTICE_DISTANCE = 6;
const NOTICE_CHANCE = 0.6;
const NOTICE_DELAY = 700;

const GAME_COLOUR = '#ffc94d';

/** How long guests stay quiet after that, or they would never stop when someone enchants a whole room. */
const QUIET_SECONDS = 5;

const wandBar = getElement('wandBar');
const wandButton = getElement('wandButton');
const wandHint = getElement('wandHint');
const shapeBar = getElement('shapeBar');
const spellButtons = new Map<SpellId, HTMLElement>();

/** How many points of the line that is being drawn are on each piece. */
const pointCounts = new Map<Furniture, number>();

let quietUntil = 0;

/** Whether the player holds the wand because of what they play. */
let isForGame = false;

/** The shapes that have a button now. */
let shownShapes = '';

/** The middle of a piece, as the position of a tile. It can be halfway two of them. */
function getCentre({ type, x, y, rotation }: Furniture): Point {
  const { width, depth } = getFootprint(CATALOGUE[type], rotation);

  return { x: x + (width - 1) / 2, y: y + (depth - 1) / 2 };
}

/** The piece at a position on the screen, also behind someone who sits on it. */
export function findEnchantableAt(position: Vector): Furniture | null {
  const item = findItemAt(...position);
  const furniture = item?.furniture ?? item?.character?.seat?.furniture;

  return furniture && canEnchant(furniture) ? furniture : null;
}

function getMiddle(values: number[]): number {
  return (Math.min(...values) + Math.max(...values)) / 2;
}

/** The piece that is closest to the middle of a line, unless it is too far away. */
function findNearestTo(line: Vector[]): Furniture | null {
  const middleX = getMiddle(line.map(([x]) => x));
  const middleY = getMiddle(line.map(([, y]) => y));
  let nearest: Furniture | null = null;
  let nearestDistance = AIM_DISTANCE;

  for (const furniture of room.furniture.filter(canEnchant)) {
    const { x, y } = getCentre(furniture);
    const [screenX, screenY] = toScreen(x + 0.5, y + 0.5);
    const distance = Math.hypot(screenX - middleX, screenY - middleY);

    if (distance < nearestDistance) {
      nearest = furniture;
      nearestDistance = distance;
    }
  }

  return nearest;
}

/** The piece that most of a line goes over, or else the nearest one. */
function findTarget(line: Vector[]): Furniture | null {
  const [most] = [...pointCounts].sort(([, first], [, second]) => second - first);

  return most?.[0] ?? findNearestTo(line);
}

/** Stops drawing without casting anything. */
export function cancelLine(): void {
  Object.assign(wand, { line: null, target: null });
  pointCounts.clear();
}

/** Whoever sits on an enchanted piece always has something to say about it, and others close by sometimes do. */
function findWitness(furniture: Furniture): Character | null {
  const sitter = furniture.occupants.find((occupant) => occupant?.seat?.furniture === furniture);

  if (sitter) {
    return sitter.isPlayer ? null : sitter;
  }

  const { x, y } = getCentre(furniture);
  const getDistance = (character: Character) => Math.hypot(character.x - x, character.y - y);
  const [nearest] = room.characters
    .filter((character) => character.kind === 'avatar' && !character.isPlayer)
    .sort((first, second) => getDistance(first) - getDistance(second));
  const isNoticed = nearest && getDistance(nearest) < NOTICE_DISTANCE && Math.random() < NOTICE_CHANCE;

  return isNoticed ? nearest : null;
}

/** Goes up when a spell starts, and down when it ends. */
function playSpellSound(spell: SpellId, isOn: boolean): void {
  const [low, high] = spell === 'float' ? [330, 880] : [220, 520];
  playSlide(isOn ? low : high, isOn ? high : low, 0.35);
}

/** Casts a spell on a piece, or ends the same spell. */
export function enchant(spell: SpellId, furniture: Furniture): void {
  const isOn = castSpell(spell, furniture);
  const witness = isOn && clock.now > quietUntil ? findWitness(furniture) : null;
  wand.hasCast = true;
  pointWandAt(player, getCentre(furniture));
  playSpellSound(spell, isOn);

  if (witness) {
    quietUntil = clock.now + QUIET_SECONDS;
    setTimeout(() => showBotLine(witness, spell), NOTICE_DELAY);
  }
}

/** Starts a line at a position on the screen, or makes it longer. */
export function drawWith(position: Vector): void {
  const line = wand.line ?? [];
  line.push(position);
  wand.line = line;

  // In a game, it doesn't matter where the player draws.
  if (isForGame) {
    return;
  }

  const furniture = findEnchantableAt(position);

  if (furniture) {
    pointCounts.set(furniture, (pointCounts.get(furniture) ?? 0) + 1);
  }

  wand.target = findTarget(line);
}

/** Uses a shape in a game. */
function useShape(shape: MagicShape | null): boolean {
  const isUseful = play.activity?.drawShape?.(shape) ?? false;

  if (!isUseful) {
    showEffect(player, 'puff');
    playErrorBlip();
  }

  return isUseful;
}

/** Casts the spell that was drawn, if it was one, or uses the shape in a game. */
export function finishLine(): void {
  const { line, target } = wand;

  if (!line) {
    return;
  }

  const shape = recogniseShape(line);
  cancelLine();

  if (isForGame) {
    wand.trail = { points: line, colour: useShape(shape) ? GAME_COLOUR : null, releasedAt: clock.now };

    return;
  }

  const spell = target && findSpell(shape);
  wand.trail = { points: line, colour: spell && SPELLS[spell].colour, releasedAt: clock.now };

  if (spell && target) {
    enchant(spell, target);
  } else {
    showEffect(player, 'puff');
    playErrorBlip();
  }
}

function pickSpell(spell: SpellId | null): void {
  wand.pickedSpell = spell;
  spellButtons.forEach((button, id) => setPressed(button, id === spell));
}

function showWand(): void {
  wandBar.classList.toggle('open', wand.isOut);
  setPressed(wandButton, wand.isOut);
  getElement('roomCanvas').classList.toggle('wand', wand.isOut);
}

export function putWandAway(): void {
  wand.isOut = false;
  cancelLine();
  pickSpell(null);
  showWand();

  if (player.heldProp === 'wand') {
    player.heldProp = null;
  }
}

/** Puts the wand away and everything back on the floor, because building needs to show where things really are. */
export function stopMagic(): void {
  putWandAway();
  removeAllEnchantments();
}

function takeWandOut(): void {
  wand.isOut = true;
  showWand();
}

function toggleWand(): void {
  unlockAudio();

  if (wand.isOut) {
    putWandAway();
  } else {
    takeWandOut();
  }
}

/** Takes the wand out for a game that needs it, and puts it away for everything else that the player does. */
function prepareForGame(): void {
  const needsWand = play.activity?.drawShape !== undefined;

  if (needsWand !== isForGame) {
    putWandAway();
    isForGame = needsWand;

    if (needsWand) {
      takeWandOut();
    }
  } else if (isPlaying() && !needsWand && wand.isOut) {
    putWandAway();
  }
}

function createShapeButton(shape: MagicShape): HTMLElement {
  const { name, icon } = SHAPES[shape];
  const button = document.createElement('button');
  button.className = 'button';
  button.title = name;
  button.setAttribute('aria-label', name);
  button.append(createIcon(icon));
  button.onclick = () => useShape(shape);

  return button;
}

/** Shows a button for every shape to a player who asked for help, for who can't draw them. */
function updateShapeBar(): void {
  const shapes = (play.hasHelp && play.activity?.listShapes?.()) || [];
  const newShapes = shapes.join();

  if (newShapes !== shownShapes) {
    shownShapes = newShapes;
    shapeBar.replaceChildren(...shapes.map(createShapeButton));
  }
}

/** Keeps the wand in the hand of the player, who can't do anything else with it. Called every frame. */
export function updateWand(): void {
  removeOldEnchantments();
  prepareForGame();
  updateShapeBar();
  wandBar.hidden = isPlaying() || uiState.mode === 'build';
  wandHint.hidden = wand.hasCast;

  if (!wand.isOut) {
    return;
  }

  player.heldProp = 'wand';

  if (wand.line) {
    pointWandAt(player, wand.target ? getCentre(wand.target) : player);
  }
}

export function setUpWand(): void {
  wandButton.prepend(createIcon('wand'));
  wandButton.onclick = toggleWand;

  for (const id of SPELL_IDS) {
    const { name, shape } = SPELLS[id];
    const button = document.createElement('button');
    button.className = 'button';
    button.append(createIcon(SHAPES[shape].icon), name);
    button.onclick = () => pickSpell(wand.pickedSpell === id ? null : id);
    setPressed(button, false);
    spellButtons.set(id, button);
    getElement('spells').append(button);
  }
}
