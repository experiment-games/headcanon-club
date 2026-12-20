import { texts } from '../languages/texts';
import { noteDeed } from '../quests/deeds';
import { findItemAt } from '../rendering/drawList';
import { getTileAt } from '../rendering/view';
import { getWallPointAt } from '../rendering/walls';
import { getWireEnd } from '../rendering/wires';
import { saveGame } from '../save';
import { playBlip, playErrorBlip } from '../sound';
import type { Furniture, Vector } from '../types';
import { findOnFloor, findOnWall } from '../world/room';
import { room } from '../world/state';
import { spool } from '../wires/spoolState';
import { canToggleWire, isWirable, toggleWire } from '../wires/wires';
import { createIcon, getElement, setPressed } from './elements';

// The spool of the player. They pull a wire from one piece to another, or take one away in the same way. Who can't drag
// picks both ends one after the other.

/** How far next to a piece a wire can end, in low-resolution pixels. A finger covers what it points at. */
const AIM_DISTANCE = 16;

const pickEndsButton = getElement('pickEndsButton');
const spoolHint = getElement('spoolHint');

function findNearestTo([x, y]: Vector): Furniture | null {
  let nearest: Furniture | null = null;
  let nearestDistance = AIM_DISTANCE;

  for (const furniture of room.furniture.filter(isWirable)) {
    const [endX, endY] = getWireEnd(furniture);
    const distance = Math.hypot(endX - x, endY - y);

    if (distance < nearestDistance) {
      nearest = furniture;
      nearestDistance = distance;
    }
  }

  return nearest;
}

/** The piece that a wire can go to at a position on the screen, also behind someone who sits on it. */
function findWirableAt(position: Vector): Furniture | null {
  const item = findItemAt(...position);
  const wallPoint = getWallPointAt(...position);
  const furniture =
    item?.furniture ??
    item?.character?.seat?.furniture ??
    findOnFloor(getTileAt(...position)) ??
    (wallPoint && findOnWall(wallPoint));

  return furniture && isWirable(furniture) ? furniture : findNearestTo(position);
}

/** Stops making a wire. */
export function cancelWire(): void {
  Object.assign(spool, { from: null, end: null, target: null });
}

function connect(from: Furniture, to: Furniture): void {
  const isConnected = toggleWire(from, to);

  if (isConnected === null) {
    playErrorBlip();

    return;
  }

  playBlip(isConnected ? 660 : 330, 0.09);
  spool.hasConnected = true;

  if (isConnected) {
    noteDeed({ kind: 'wire', from, to });
  }

  saveGame();
}

/** Starts pulling a wire at a position on the screen, or pulls it on. */
export function pullWire(position: Vector): void {
  spool.from ??= findWirableAt(position);

  if (spool.from) {
    const target = findWirableAt(position);
    spool.end = position;
    spool.target = target && canToggleWire(spool.from, target) ? target : null;
  }
}

/** Lets go of the wire, and connects it if there is something at its end. */
export function letGoOfWire(): void {
  const { from, target } = spool;
  cancelWire();

  if (from && target) {
    connect(from, target);
  }
}

/** Picks the first or the second end of a wire. Returns false if the player is not doing that, or not there. */
export function pickEndAt(position: Vector): boolean {
  const furniture = spool.isPicking ? findWirableAt(position) : null;

  if (!furniture) {
    return false;
  }

  const { from } = spool;

  if (from === null) {
    spool.from = furniture;
    playBlip(520);
  } else {
    cancelWire();

    if (from !== furniture) {
      connect(from, furniture);
    }
  }

  return true;
}

function setPicking(isPicking: boolean): void {
  spool.isPicking = isPicking;
  cancelWire();
  setPressed(pickEndsButton, isPicking);
}

/** Keeps the spool in the hand of the player while they hold it. Called every frame. */
export function updateSpool(isHeld: boolean): void {
  if (isHeld !== spool.isOut) {
    spool.isOut = isHeld;
    setPicking(false);
    getElement('roomCanvas').classList.toggle('spool', isHeld);
  }

  // The player can go to another room, or put the piece away.
  if (spool.from && !room.furniture.includes(spool.from)) {
    cancelWire();
  }

  pickEndsButton.hidden = !isHeld;
  spoolHint.hidden = !isHeld || (spool.hasConnected && !spool.isPicking);
  spoolHint.textContent = spool.isPicking ? texts.menus.pickTwoThings : texts.menus.pullBetweenTwoThings;
}

export function setUpSpool(): void {
  pickEndsButton.prepend(createIcon('plug'));
  pickEndsButton.onclick = () => setPicking(!spool.isPicking);
}
