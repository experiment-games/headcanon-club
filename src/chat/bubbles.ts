import { mixColours } from '../drawing/colour';
import { pickRandom } from '../random';
import { getCharacterPosition, view } from '../rendering/view';
import { playBlip } from '../sound';
import type { Character } from '../types';
import { getElement } from '../ui/elements';
import { getFlyingHeight } from '../world/animation';
import { getHeight, player } from '../world/characters';
import { clock, room } from '../world/state';
import { BOT_LINES, type BotLineKind } from './botLines';

const FADE_AFTER_SECONDS = 5.5;
const REMOVE_AFTER_SECONDS = 6.3;
const RISE_PIXELS_PER_SECOND = 7;

/** Space to keep free between a bubble and the sides of the screen, in CSS pixels. */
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

function createBubbleElement(character: Character, text: string): HTMLElement {
  const name = document.createElement('b');
  name.textContent = `${character.name}:`;
  name.style.color = mixColours(character.look?.clothes.top.colour ?? '#8d96b3', '#1b1730', 0.35);

  const element = document.createElement('div');
  element.className = character.isPlayer ? 'bubble own' : 'bubble';
  element.append(name, text);

  return element;
}

/** Where the middle of a bubble is on the screen. It is above whoever said it, or as close to that as fits. */
function getShownX({ element, x }: Bubble): number {
  const closestToSide = element.offsetWidth / 2 + MARGIN;
  const stageWidth = view.width * view.scale;

  return Math.max(closestToSide, Math.min(stageWidth - closestToSide, x + view.originX * view.scale));
}

/** Whether whoever said it was in the part of the room that is on the screen. */
function isSpeakerInView({ x, feetY }: Bubble): boolean {
  const { scale, width, height, originX, originY } = view;
  const column = x / scale + originX;
  const row = feetY / scale + originY;

  return column >= 0 && column <= width && row >= 0 && row <= height;
}

/** Moves older bubbles up to make room for a new one. */
function pushOlderBubbles(newBubble: Bubble): void {
  const newX = getShownX(newBubble);
  const isNearby = (bubble: Bubble) =>
    Math.abs(getShownX(bubble) - newX) < 150 && Math.abs(bubble.y - newBubble.y) < 60;

  for (const bubble of bubbles) {
    if (isNearby(bubble)) {
      const newerBubbles = bubbles.filter((other) => other.createdAt > bubble.createdAt && isNearby(other));
      bubble.y = Math.min(bubble.y, newBubble.y - 28 * (1 + newerBubbles.length));
    }
  }
}

/** Shows a speech bubble. For the player, only playerSay() may call this, so that typed text can't get through. */
export function showBubble(character: Character, text: string): void {
  // Replies take a moment, so the player may have left the room already.
  if (!room.characters.includes(character)) {
    return;
  }

  const [x, y] = getCharacterPosition(character);
  const bubble: Bubble = {
    element: createBubbleElement(character, text),
    x: (x - view.originX) * view.scale,
    y: (y - getHeight(character) - getFlyingHeight(character) - view.originY) * view.scale,
    feetY: (y - view.originY) * view.scale,
    createdAt: clock.now,
  };

  getElement('bubbles').append(bubble.element);

  if (isSpeakerInView(bubble)) {
    pushOlderBubbles(bubble);
  }

  bubbles.push(bubble);

  if (character.isPlayer) {
    playBlip(740, 0.05, 0.05);
  } else {
    playBlip(520, 0.04, 0.025);
  }
}

/** Has a bot say a random line of this kind. */
export function showBotLine(bot: Character, kind: BotLineKind): void {
  showBubble(bot, pickRandom(BOT_LINES[kind]).replace('{name}', player.name));
}

/** Floats the bubbles up, then fades and removes them. */
export function updateBubbles(seconds: number): void {
  for (const bubble of [...bubbles]) {
    const { element, createdAt } = bubble;
    const age = clock.now - createdAt;
    bubble.y -= seconds * RISE_PIXELS_PER_SECOND;
    element.style.left = `${getShownX(bubble)}px`;
    element.style.top = `${Math.max(22, bubble.y + view.originY * view.scale)}px`;
    element.style.visibility = isSpeakerInView(bubble) ? '' : 'hidden';

    if (age > FADE_AFTER_SECONDS) {
      element.style.opacity = '0';
    }

    if (age > REMOVE_AFTER_SECONDS) {
      element.remove();
      bubbles.splice(bubbles.indexOf(bubble), 1);
    }
  }
}

export function removeAllBubbles(): void {
  for (const { element } of bubbles.splice(0)) {
    element.remove();
  }
}
