import { getCoveredTiles, rotatePoint } from '../furniture/geometry';
import { HOOP_RING } from '../furniture/hoopShape';
import { texts } from '../languages/texts';
import { pickRandom } from '../random';
import { playBlip } from '../sound';
import type { Furniture, Point, Point3D, Vector } from '../types';
import { getPosition, player, raiseArms, walkTo } from '../world/characters';
import { isInsideRoom } from '../world/room';
import { isEvenFloor } from '../world/roomShapes';
import { gym, room, tileMaps } from '../world/state';
import type { Activity, Aim, Marker } from './activity';
import { carrying, facePoint, hold, listSourceMarkers, pickUpAt, type Product, showWhereToGet } from './carrying';
import { countMistake, getCurrentEase } from './challenge';
import { completeTask } from './completeTask';
import { showEffect } from './effects';
import { type EaseRange, pickByEase } from './level';
import { isNewTo, play } from './playState';

const BALL: Product = {
  id: 'basketball',
  icon: 'basketball',
  prop: 'basketball',
  stationType: 'ballRack',
  stationHeight: 44,
  prepareSeconds: 0.4,
};

/** Where to throw from, for a hoop at 0,0 that looks towards +x. */
const SPOTS: Vector[] = [
  [3, 0],
  [3, -1],
  [3, 1],
  [4, 0],
  [4, -2],
  [4, 2],
];

const SPOT_COLOUR = '#ffc94d';

/** How long the marker takes to go to the other side and back. */
const AIM_SECONDS: EaseRange = { veryHard: 1.5, hard: 2.2, easy: 2.2 };

/** How much of the bar is right. */
const TARGET_SIZE: EaseRange = { veryHard: 0.08, hard: 0.16, easy: 0.56 };

const THROW_SECONDS = 0.75;
const FALL_SECONDS = 0.4;
const RETURN_SECONDS = 0.6;

const HAND_HEIGHT = 24;
const THROW_ARC = 20;
const RETURN_ARC = 9;

interface Throw {
  from: Point3D;
  isHit: boolean;
  seconds: number;
}

let spot: Point | null = null;
/** The marker keeps its speed until the throw, also when the player turns on help. */
let aim: { seconds: number; roundSeconds: number; targetStart: number; targetEnd: number } | null = null;
let flight: Throw | null = null;

function findHoop(): Furniture | undefined {
  return room.furniture.find(({ type }) => type === 'hoop');
}

function chooseSpot(): void {
  const hoop = findHoop();
  const size = { width: 1, depth: 1 };
  const tiles = hoop ? getCoveredTiles(size, hoop.x, hoop.y, hoop.rotation, SPOTS) : [];
  const freeTiles = tiles.filter(
    (tile) =>
      hoop && isInsideRoom(tile.x, tile.y) && !tileMaps.solid[tile.y][tile.x] && isEvenFloor(room.shape, [hoop, tile]),
  );
  const otherTiles = freeTiles.filter(({ x, y }) => x !== spot?.x || y !== spot.y);
  spot = otherTiles.length ? pickRandom(otherTiles) : (freeTiles.at(0) ?? null);
}

function getHand(): Point3D {
  const [x, y] = getPosition(player);

  return { x: x + 0.5, y: y + 0.5, z: HAND_HEIGHT };
}

/** The middle of the ring. */
function getRing({ x, y, rotation }: Furniture): Point3D {
  const [ringX, ringY] = rotatePoint(HOOP_RING.x, HOOP_RING.y, rotation, { width: 1, depth: 1 });

  return { x: x + ringX, y: y + ringY, z: HOOP_RING.z + 2 };
}

/** The middle of the ring, or a point on its edge for a miss. */
function getGoal({ from, isHit }: Throw): Point3D {
  const hoop = findHoop();

  if (!hoop) {
    return from;
  }

  const ring = getRing(hoop);

  if (isHit) {
    return ring;
  }

  const distance = Math.hypot(from.x - ring.x, from.y - ring.y);

  return {
    x: ring.x + ((from.x - ring.x) / distance) * 0.25,
    y: ring.y + ((from.y - ring.y) / distance) * 0.25,
    z: ring.z + 1,
  };
}

/** A point on an arc between two others, at a part of the way. */
function getArcPoint(from: Point3D, to: Point3D, height: number, progress: number): Point3D {
  return {
    x: from.x + (to.x - from.x) * progress,
    y: from.y + (to.y - from.y) * progress,
    z: from.z + (to.z - from.z) * progress + height * 4 * progress * (1 - progress),
  };
}

function getBallPosition(currentThrow: Throw): Point3D {
  const { from, isHit, seconds } = currentThrow;
  const goal = getGoal(currentThrow);

  if (seconds < THROW_SECONDS) {
    return getArcPoint(from, goal, THROW_ARC, seconds / THROW_SECONDS);
  }

  if (isHit) {
    const progress = Math.min(1, (seconds - THROW_SECONDS) / FALL_SECONDS);

    return { ...goal, z: goal.z * (1 - progress * progress) };
  }

  return getArcPoint(goal, getHand(), RETURN_ARC, Math.min(1, (seconds - THROW_SECONDS) / RETURN_SECONDS));
}

function startAiming(): void {
  const hoop = findHoop();

  if (!hoop) {
    return;
  }

  const ease = getCurrentEase();
  const size = pickByEase(TARGET_SIZE, ease);
  const targetStart = (1 - size) * (0.25 + Math.random() * 0.5);
  facePoint(hoop);
  aim = { seconds: 0, roundSeconds: pickByEase(AIM_SECONDS, ease), targetStart, targetEnd: targetStart + size };
}

function goToSpot(): void {
  if (!spot) {
    return;
  }

  if (carrying.product !== BALL) {
    showWhereToGet(BALL);

    return;
  }

  walkTo(player, spot.x, spot.y, {
    onArrive() {
      if (play.activity === BASKETBALL && player.x === spot?.x && player.y === spot.y) {
        startAiming();
      }
    },
  });
}

/** Where the marker is now, and where it should be. */
function getAim(): Aim | null {
  if (!aim) {
    return null;
  }

  const { seconds, roundSeconds, targetStart, targetEnd } = aim;

  return { position: 0.5 - 0.5 * Math.cos((seconds / roundSeconds) * Math.PI * 2), targetStart, targetEnd };
}

function throwBall({ position, targetStart, targetEnd }: Aim): void {
  aim = null;
  flight = { from: getHand(), isHit: position >= targetStart && position <= targetEnd, seconds: 0 };
  hold(null);
  raiseArms(player);
  playBlip(520, 0.08);
}

/** The ball goes through the ring, or bounces back so that the player can try again right away. */
function finishThrow({ isHit }: Throw): void {
  flight = null;

  if (isHit) {
    chooseSpot();
    completeTask();
  } else {
    countMistake();
    hold(BALL);
    startAiming();
  }
}

function updateFlight(currentThrow: Throw, seconds: number): void {
  const wasInAir = currentThrow.seconds < THROW_SECONDS;
  currentThrow.seconds += seconds;

  if (wasInAir && currentThrow.seconds >= THROW_SECONDS) {
    playBlip(currentThrow.isHit ? 740 : 240, 0.08);

    if (currentThrow.isHit) {
      showEffect(player, 'happy');
    }
  }

  if (currentThrow.seconds >= THROW_SECONDS + (currentThrow.isHit ? FALL_SECONDS : RETURN_SECONDS)) {
    finishThrow(currentThrow);
  }
}

function stop(): void {
  spot = null;
  aim = null;
  flight = null;
}

/** The throw from the player to the hoop, and before that the place to throw from. */
function listSights(): Point3D[] {
  const hoop = findHoop();

  if (hoop && (aim || flight)) {
    return [getRing(hoop), getHand()];
  }

  return spot && carrying.product === BALL ? [{ x: spot.x + 0.5, y: spot.y + 0.5, z: 0 }] : [];
}

function listMarkers(): Marker[] {
  const needsBall = !carrying.product && !carrying.preparation && !flight;
  const isPointed = play.activity !== null && isNewTo(play.activity) && needsBall;

  return listSourceMarkers([BALL], isPointed ? BALL : null);
}

export const BASKETBALL: Activity = {
  id: 'basketball',
  name: texts.activities.basketball.name,
  icon: 'basketball',
  group: 'sport',
  hint: texts.activities.basketball.hint,
  countIcon: 'basketball',
  countLabel: texts.activities.basketball.countLabel,
  coinsPerLevel: { easy: 1, medium: 1, hard: 1, veryHard: 2 },
  home: gym,
  start: chooseSpot,
  stop,
  update(seconds) {
    if (aim) {
      aim.seconds += seconds;
    }

    if (flight) {
      updateFlight(flight, seconds);
    }
  },
  clickAnywhere() {
    const currentAim = getAim();

    if (currentAim) {
      throwBall(currentAim);
    }

    return currentAim !== null || flight !== null;
  },
  clickTile(tile) {
    const isSpot = tile.x === spot?.x && tile.y === spot.y;

    if (isSpot) {
      goToSpot();
    }

    return isSpot;
  },
  clickFurniture(furniture) {
    if (furniture.type === 'hoop') {
      goToSpot();

      return true;
    }

    return pickUpAt(furniture, [BALL]);
  },
  listMarkers,
  listLitTiles: () => (spot && !aim && !flight ? [{ tile: spot, colour: SPOT_COLOUR }] : []),
  listFlyingProps: () => (flight ? [{ ...getBallPosition(flight), prop: BALL.prop }] : []),
  getAim,
  listSights,
};
