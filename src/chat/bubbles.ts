import { mixColours } from '../drawing/colour';
import { CATALOGUE } from '../furniture/catalogue';
import type { Parrot } from '../furniture/definition';
import { rotatePoint } from '../furniture/geometry';
import { fillIn } from '../languages/texts';
import { isInCloseUp } from '../play/playState';
import { getCharacterPosition, toScreen, view } from '../rendering/view';
import { playBlip, playSlide } from '../sound';
import type { Character, Furniture, Vector } from '../types';
import { getElement } from '../ui/elements';
import { getFlyingHeight } from '../world/animation';
import { getHeight, player } from '../world/characters';
import { clock, room } from '../world/state';
import { type BotLineKind, pickBotLine } from './botLines';
import { type BubbleBox, stackBubbles } from './bubbleLayout';

const FADE_AFTER_SECONDS = 5.5;
const REMOVE_AFTER_SECONDS = 6.3;
const RISE_PIXELS_PER_SECOND = 7;

/** For the name of someone without clothes, such as an animal. */
const DEFAULT_COLOUR = '#8d96b3';

/** Space to keep free between a bubble and the sides and top of the screen, in CSS pixels. */
const MARGIN = 8;

interface Bubble {
  element: HTMLElement;
  /** In CSS pixels from tile 0,0, because the view can move. */
  x: number;
  y: number;
  /** Where the feet of whoever said it were. */
  feetY: number;
  createdAt: number;
}

const bubbles: Bubble[] = [];

/** Who says something, and where their feet and their head are. */
interface Speaker {
  name: string;
  colour: string;
  isPlayer: boolean;
  feet: Vector;
  /** In pixels above the feet. */
  height: number;
}

function createBubbleElement(speaker: Speaker, text: string): HTMLElement {
  const name = document.createElement('b');
  name.textContent = `${speaker.name}:`;
  name.style.color = mixColours(speaker.colour, '#1b1730', 0.35);

  const element = document.createElement('div');
  element.className = speaker.isPlayer ? 'bubble own' : 'bubble';
  element.append(name, text);

  return element;
}

/** Where a bubble would be on the screen without any others: above whoever said it, or as close to that as fits. */
function getBox({ element, x, y }: Bubble): BubbleBox {
  const { offsetWidth: width, offsetHeight: height } = element;
  const closestToSide = width / 2 + MARGIN;
  const stageWidth = view.width * view.scale;

  return {
    middle: Math.max(closestToSide, Math.min(stageWidth - closestToSide, x + view.originX * view.scale)),
    bottom: Math.max(height + MARGIN, y + view.originY * view.scale),
    width,
    height,
  };
}

/** Whether whoever said it was in the part of the room that is on the screen. */
function isSpeakerInView({ x, feetY }: Bubble): boolean {
  const { scale, width, height, originX, originY } = view;
  const column = x / scale + originX;
  const row = feetY / scale + originY;

  return column >= 0 && column <= width && row >= 0 && row <= height;
}

/** Shows the bubbles where they don't overlap. This changes all the time, because the view and the bubbles move. */
function placeBubbles(): void {
  const shownBubbles = bubbles.filter(isSpeakerInView);
  const boxes = shownBubbles.map(getBox);
  const bottoms = stackBubbles(boxes);

  for (const bubble of bubbles) {
    bubble.element.style.visibility = shownBubbles.includes(bubble) ? '' : 'hidden';
  }

  shownBubbles.forEach((bubble, i) => {
    // It stays up there, also when what it made room for is gone.
    if (bottoms[i] < boxes[i].bottom) {
      bubble.y = bottoms[i] - view.originY * view.scale;
    }

    bubble.element.style.left = `${boxes[i].middle}px`;
    bubble.element.style.top = `${bottoms[i]}px`;
  });
}

function addBubble(speaker: Speaker, text: string): void {
  const [x, y] = speaker.feet;
  const bubble: Bubble = {
    element: createBubbleElement(speaker, text),
    x: (x - view.originX) * view.scale,
    y: (y - speaker.height - view.originY) * view.scale,
    feetY: (y - view.originY) * view.scale,
    createdAt: clock.now,
  };

  getElement('bubbles').append(bubble.element);
  bubbles.push(bubble);
}

/** Shows a speech bubble. For the player, only playerSay() may call this, so that typed text can't get through. */
export function showBubble(character: Character, text: string): void {
  // Replies take a moment, so the player may have left the room already. A bubble would cover the close-up of a game.
  if (!room.characters.includes(character) || isInCloseUp()) {
    return;
  }

  const { name, look, isPlayer = false } = character;
  const height = getHeight(character) + getFlyingHeight(character);
  const colour = look?.clothes.top.colour ?? DEFAULT_COLOUR;
  addBubble({ name, colour, isPlayer, feet: getCharacterPosition(character), height }, text);

  if (isPlayer) {
    playBlip(740, 0.05, 0.05);
  } else {
    playBlip(520, 0.04, 0.025);
  }
}

/** Shows a speech bubble above a parrot that is a part of a piece. */
export function showPieceBubble({ type, x, y, rotation }: Furniture, parrot: Parrot, text: string): void {
  if (isInCloseUp()) {
    return;
  }

  const [placeX, placeY] = rotatePoint(...parrot.place, rotation, CATALOGUE[type]);
  const feet = toScreen(x + placeX, y + placeY);
  addBubble({ name: parrot.name, colour: parrot.colour, isPlayer: false, feet, height: parrot.height }, text);
  playSlide(900, 1300, 0.09, 0.05);
}

/** Has a bot say a random line of this kind. */
export function showBotLine(bot: Character, kind: BotLineKind): void {
  showBubble(bot, fillIn(pickBotLine(kind, bot.name), { name: player.name }));
}

/** Floats the bubbles up, then fades and removes them. Called every frame. */
export function updateBubbles(seconds: number): void {
  for (const bubble of [...bubbles]) {
    const { element, createdAt } = bubble;
    const age = clock.now - createdAt;
    bubble.y -= seconds * RISE_PIXELS_PER_SECOND;

    if (age > FADE_AFTER_SECONDS) {
      element.style.opacity = '0';
    }

    if (age > REMOVE_AFTER_SECONDS) {
      element.remove();
      bubbles.splice(bubbles.indexOf(bubble), 1);
    }
  }

  placeBubbles();
}

export function removeAllBubbles(): void {
  for (const { element } of bubbles.splice(0)) {
    element.remove();
  }
}
