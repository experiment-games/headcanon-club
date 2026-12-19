import { showBotLine } from '../chat/bubbles';
import { getMiddle } from '../furniture/middle';
import { canEnchant, castSpell, removeAllEnchantments, removeOldEnchantments } from '../magic/enchantments';
import { type MagicShape, recogniseShape, SHAPES } from '../magic/shapes';
import { findSpell, SPELL_IDS, type SpellId, SPELLS } from '../magic/spells';
import { wand } from '../magic/wandState';
import { showEffect } from '../play/effects';
import { play } from '../play/playState';
import { noteDeed } from '../quests/deeds';
import { findItemAt } from '../rendering/drawList';
import { toScreen } from '../rendering/view';
import { playErrorBlip, playSlide } from '../sound';
import type { Character, Furniture, Vector } from '../types';
import { player, pointWandAt } from '../world/characters';
import { clock, room } from '../world/state';
import { createIcon, getElement, setPressed } from './elements';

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

const spellBar = getElement('spells');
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

/** The piece at a position on the screen, also behind someone who sits on it. */
export function findEnchantableAt(position: Vector): Furniture | null {
  const item = findItemAt(...position);
  const furniture = item?.furniture ?? item?.character?.seat?.furniture;

  return furniture && canEnchant(furniture) ? furniture : null;
}

function getMiddleOf(values: number[]): number {
  return (Math.min(...values) + Math.max(...values)) / 2;
}

/** The piece that is closest to the middle of a line, unless it is too far away. */
function findNearestTo(line: Vector[]): Furniture | null {
  const middleX = getMiddleOf(line.map(([x]) => x));
  const middleY = getMiddleOf(line.map(([, y]) => y));
  let nearest: Furniture | null = null;
  let nearestDistance = AIM_DISTANCE;

  for (const furniture of room.furniture.filter(canEnchant)) {
    const { x, y } = getMiddle(furniture);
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

  const { x, y } = getMiddle(furniture);
  const getDistance = (character: Character) => Math.hypot(character.x - x, character.y - y);
  const [nearest] = room.characters
    .filter((character) => character.kind === 'avatar' && !character.isPlayer)
    .sort((first, second) => getDistance(first) - getDistance(second));
  const isNoticed = nearest && getDistance(nearest) < NOTICE_DISTANCE && Math.random() < NOTICE_CHANCE;

  return isNoticed ? nearest : null;
}

/** Goes up when a spell starts, and down when it ends. */
function playSpellSound(spell: SpellId, isOn: boolean): void {
  const [low, high] = SPELLS[spell].pitches;
  playSlide(isOn ? low : high, isOn ? high : low, 0.35);
}

/** Casts a spell on a piece, or ends the same spell. */
export function enchant(spell: SpellId, furniture: Furniture): void {
  const isOn = castSpell(spell, furniture);
  noteDeed({ kind: 'spell', spell, furniture, isOn });
  const witness = isOn && clock.now > quietUntil ? findWitness(furniture) : null;
  wand.hasCast = true;
  pointWandAt(player, getMiddle(furniture));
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

/** Takes the wand out, or lowers it. */
function setOut(isOut: boolean): void {
  wand.isOut = isOut;
  cancelLine();
  pickSpell(null);
  getElement('roomCanvas').classList.toggle('wand', isOut);

  if (!isOut && player.heldProp === 'wand') {
    player.heldProp = null;
  }
}

/** Puts everything back on the floor, because building needs to show where things really are. */
export function stopMagic(): void {
  setOut(false);
  removeAllEnchantments();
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

/** Keeps the wand in the hand of the player, if they hold it or if a game needs it. Called every frame. */
export function updateWand(isHeld: boolean): void {
  const needsWand = play.activity?.drawShape !== undefined;
  removeOldEnchantments();

  if (needsWand !== isForGame || (isHeld || needsWand) !== wand.isOut) {
    isForGame = needsWand;
    setOut(isHeld || needsWand);
  }

  updateShapeBar();
  spellBar.hidden = !isHeld;
  wandHint.hidden = !isHeld || wand.hasCast;

  if (!wand.isOut) {
    return;
  }

  player.heldProp = 'wand';

  if (wand.line) {
    pointWandAt(player, wand.target ? getMiddle(wand.target) : player);
  }
}

export function setUpWand(): void {
  for (const id of SPELL_IDS) {
    const { name, shape } = SPELLS[id];
    const button = document.createElement('button');
    button.className = 'button';
    button.append(createIcon(SHAPES[shape].icon), name);
    button.onclick = () => pickSpell(wand.pickedSpell === id ? null : id);
    setPressed(button, false);
    spellButtons.set(id, button);
    spellBar.append(button);
  }
}
