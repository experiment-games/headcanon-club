import { drawIcon, ICON_SIZE } from '../drawing/icons';
import { listWaitingCustomers } from '../jobs/customers';
import { EFFECT_SECONDS, effects } from '../jobs/effects';
import { getHintedProduct, getTutorialStep, playerWork } from '../jobs/playerWork';
import { getStationProduct } from '../jobs/stations';
import type { Character, Context2D, Furniture, Vector } from '../types';
import { player } from '../world/characters';
import { clock, room } from '../world/state';
import { getSeatHeight } from './drawList';
import { getCharacterPosition, toScreen } from './view';

// Everything that floats above the room while the player is working.

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

const INK = '#1b1730';
const PAPER = '#fffdf6';
const HIGHLIGHT = '#ffc94d';
const BALLOON_SIZE = 15;
const TAG_SIZE = 13;

function getOrderBox(character: Character): Box {
  const [x, y] = getCharacterPosition(character);

  return {
    left: Math.round(x) - 7,
    top: Math.round(y - getSeatHeight(character)) - 38 - BALLOON_SIZE,
    width: BALLOON_SIZE,
    height: BALLOON_SIZE,
  };
}

function getStationBox(station: Furniture): Box {
  const height = getStationProduct(station)?.stationHeight ?? 0;
  const [x, y] = toScreen(station.x + 0.5, station.y + 0.5, height);

  return { left: Math.round(x) - 6, top: Math.round(y) - TAG_SIZE, width: TAG_SIZE, height: TAG_SIZE };
}

/** Shows what waiting customers want. */
function drawOrders(context: Context2D): void {
  for (const { character, wantedProduct } of listWaitingCustomers()) {
    const { left, top } = getOrderBox(character);
    context.fillStyle = INK;
    context.fillRect(left + 1, top, BALLOON_SIZE - 2, BALLOON_SIZE);
    context.fillRect(left, top + 1, BALLOON_SIZE, BALLOON_SIZE - 2);
    context.fillRect(left + 6, top + BALLOON_SIZE, 3, 2);
    context.fillStyle = PAPER;
    context.fillRect(left + 1, top + 1, BALLOON_SIZE - 2, BALLOON_SIZE - 2);
    context.fillRect(left + 7, top + BALLOON_SIZE - 1, 1, 2);
    drawIcon(context, wantedProduct.icon, left + 3, top + 3);
  }
}

/** Shows what can be picked up where, and how far along it is. */
function drawStations(context: Context2D): void {
  const { preparation } = playerWork;

  for (const station of room.furniture) {
    const product = getStationProduct(station);

    if (!product) {
      continue;
    }

    const { left, top } = getStationBox(station);
    const isHinted = product === getHintedProduct();
    const shake = isHinted ? Math.floor(clock.now * 8) % 2 : 0;
    context.fillStyle = INK;
    context.fillRect(left - 1, top - shake, TAG_SIZE + 2, TAG_SIZE);
    context.fillRect(left, top - 1 - shake, TAG_SIZE, TAG_SIZE + 2);
    context.fillStyle = isHinted ? HIGHLIGHT : '#3d3870';
    context.fillRect(left, top - shake, TAG_SIZE, TAG_SIZE);
    drawIcon(context, product.icon, left + 2, top + 2 - shake);

    if (preparation?.station === station) {
      const progress = 1 - preparation.secondsLeft / product.prepareSeconds;
      context.fillStyle = INK;
      context.fillRect(left - 1, top + TAG_SIZE + 1, TAG_SIZE + 2, 4);
      context.fillStyle = HIGHLIGHT;
      context.fillRect(left, top + TAG_SIZE + 2, Math.ceil(TAG_SIZE * progress), 2);
    }
  }
}

function drawHeldProduct(context: Context2D): void {
  if (playerWork.heldProduct) {
    const [x, y] = getCharacterPosition(player).map(Math.round);
    const top = y - getSeatHeight(player) - 26;
    context.fillStyle = INK;
    context.fillRect(x - 5, top - 1, ICON_SIZE + 2, ICON_SIZE + 2);
    context.fillStyle = PAPER;
    context.fillRect(x - 4, top, ICON_SIZE, ICON_SIZE);
    drawIcon(context, playerWork.heldProduct.icon, x - 4, top);
  }
}

function drawEffects(context: Context2D): void {
  for (const { icon, x, y, createdAt } of effects) {
    const progress = (clock.now - createdAt) / EFFECT_SECONDS;
    const [screenX, screenY] = toScreen(x + 0.5, y + 0.5, 46 + progress * 14);
    context.globalAlpha = Math.max(0, Math.min(1, 2 - progress * 2));
    drawIcon(context, icon, Math.round(screenX) - 4, Math.round(screenY));
    context.globalAlpha = 1;
  }
}

/** An arrow that bounces above whatever should be clicked next. */
function drawArrow(context: Context2D, { left, top, width }: Box): void {
  const centre = left + Math.floor(width / 2);
  const arrowTop = top - 9 - (Math.floor(clock.now * 4) % 2) * 2;

  // Each row has half its width in pixels, for the outline and the arrow inside it.
  [2, 2, 2, 4, 4, 3, 2, 1].forEach((halfWidth, i) => {
    context.fillStyle = INK;
    context.fillRect(centre - halfWidth, arrowTop + i, halfWidth * 2 + 1, 1);

    if (i > 0 && halfWidth > 1) {
      context.fillStyle = HIGHLIGHT;
      context.fillRect(centre - halfWidth + 1, arrowTop + i, halfWidth * 2 - 1, 1);
    }
  });
}

function drawTutorialArrow(context: Context2D): void {
  const step = getTutorialStep();

  if (step && 'customer' in step) {
    drawArrow(context, getOrderBox(step.customer.character));
  } else if (step) {
    for (const station of room.furniture) {
      if (getStationProduct(station) === step.product) {
        drawArrow(context, getStationBox(station));
      }
    }
  }
}

export function drawJobMarkers(context: Context2D): void {
  drawEffects(context);
  drawStations(context);
  drawHeldProduct(context);
  drawOrders(context);
  drawTutorialArrow(context);
}

/* Clicking */

function isInBox([x, y]: Vector, { left, top, width, height }: Box): boolean {
  return x >= left - 1 && x <= left + width && y >= top - 1 && y <= top + height + 1;
}

/** The waiting customer whose order is at a screen position. */
export function findOrderAt(position: Vector): Character | undefined {
  return listWaitingCustomers().findLast(({ character }) => isInBox(position, getOrderBox(character)))?.character;
}

/** The workstation whose icon is at a screen position. */
export function findStationTagAt(position: Vector): Furniture | undefined {
  return room.furniture.findLast(
    (furniture) => getStationProduct(furniture) && isInBox(position, getStationBox(furniture)),
  );
}
