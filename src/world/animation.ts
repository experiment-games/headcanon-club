import { LEG_LENGTH, SEATED_HEIGHT } from '../avatar/avatarParts';
import type { Pose } from '../avatar/posture';
import { CATALOGUE } from '../furniture/catalogue';
import { getCharmLift } from '../magic/charms';
import { getFurnitureLift, listShownPieces } from '../magic/enchantments';
import type { Animation, Character, Seat } from '../types';
import { clock, room, tileMaps } from './state';

const FACING_COUNT = 8;

/** In steps of 45 degrees per second. */
const TURN_SPEED = 16;

/** How long it takes to get into a pose, and back out of it. */
const BLEND_SECONDS: Record<Pose, number> = {
  stand: 0.15,
  walk: 0.12,
  dance: 0.3,
  danceArmsUp: 0.3,
  wave: 0.25,
  throw: 0.1,
  run: 0.1,
  jump: 0.08,
  fish: 0.2,
  cast: 0.12,
  dig: 0.12,
  fly: 0.25,
  skate: 0.15,
  trick: 0.08,
};

/** In pixels per second. */
const LIFT_SPEED = 45;

/** How high a broom flies, and how far it bobs up and down, in pixels. */
const FLYING_HEIGHT = 32;
const FLYING_BOB = 1.6;
const FLYING_BOB_SPEED = 2.4;

/** Someone who comes down stays on the broom until they are this close to the ground. */
const LANDING_HEIGHT = 5;

/** How much higher a seat makes someone than their legs do. A seat of this height keeps the hips where they were. */
const HIP_DIFFERENCE = LEG_LENGTH - SEATED_HEIGHT;

/** How far into the step onto a seat someone starts to turn and climb. */
const SIT_START = 0.35;

/** How far into a step someone is on the other tile. */
const STEP_MIDDLE = 0.5;
const HOP_HEIGHT = 4;

/** In tiles. This is a bit more than a diagonal step. */
const LONGEST_STEP = 1.5;
const LEAP_HEIGHT = 19;

/** Which part of a slide it takes to get onto the rail, and off it again. */
const RAIL_END = 0.16;

export const TRICK_SECONDS = 0.62;
const TRICK_HEIGHT = 17;

/** Beats before dancers move on to another dance. The last one is for a twirl. */
const BEATS_PER_DANCE = 8;
const DANCES: Pose[] = ['dance', 'danceArmsUp'];
const BEATS_PER_SECOND_WITHOUT_MUSIC = 2;

export function createAnimation(facing: number): Animation {
  return { facing, pose: 'stand', blend: 0, walkedDistance: 0, lift: 0, isSeated: false };
}

const DIGS_PER_SECOND = 2.1;

function moveTowards(value: number, target: number, distance: number): number {
  return value < target ? Math.min(target, value + distance) : Math.max(target, value - distance);
}

/** Turns from one facing (0-7) towards another one by the shortest way. The result may be halfway two facings. */
export function turnTowards(facing: number, target: number, distance: number): number {
  const half = FACING_COUNT / 2;
  const difference = ((target - facing + half + FACING_COUNT) % FACING_COUNT) - half;
  const turned = facing + moveTowards(0, difference, distance);

  return (turned + FACING_COUNT) % FACING_COUNT;
}

/** The beat that someone dances to. Dancers on neighbouring tiles do different dances. */
function getDanceBeat({ x, y, animationTime }: Character): number {
  const beat = room.musicOn ? clock.beat : animationTime * BEATS_PER_SECOND_WITHOUT_MUSIC;

  return beat + (x + y) * BEATS_PER_DANCE;
}

/** Steps go to one of the tiles around someone. Anything further is a leap. */
export function isLeaping({ x, y, nextTile }: Character): boolean {
  return nextTile !== null && Math.hypot(nextTile.x - x, nextTile.y - y) > LONGEST_STEP;
}

function isOnBroom({ isFlying, animation, seat }: Character): boolean {
  return isFlying || (animation.pose === 'fly' && animation.lift > LANDING_HEIGHT && !seat);
}

function getWantedPose(character: Character): Pose {
  if (isOnBroom(character)) {
    return 'fly';
  }

  if (character.railHeight !== null || character.gesture === 'trick') {
    return 'trick';
  }

  if (isLeaping(character)) {
    return 'jump';
  }

  if (character.nextTile) {
    if (character.runStepDuration !== null) {
      return 'run';
    }

    return character.isSkating ? 'skate' : 'walk';
  }

  if (character.gesture === 'dance') {
    return DANCES[Math.floor(getDanceBeat(character) / BEATS_PER_DANCE) % DANCES.length];
  }

  return character.gesture ?? 'stand';
}

/** Someone who stops first goes back to standing in the pose that they were in. Any other pose starts right away. */
function updatePose(character: Character, seconds: number): void {
  const { animation } = character;
  const pose = getWantedPose(character);
  const isDanceChange = DANCES.includes(pose) && DANCES.includes(animation.pose);

  if (pose === 'stand') {
    animation.blend = Math.max(0, animation.blend - seconds / BLEND_SECONDS[animation.pose]);

    return;
  }

  if (pose !== animation.pose) {
    // Legs and hips do the same in every dance, so only the arms change.
    animation.blend = isDanceChange ? animation.blend : 0;
    animation.pose = pose;
    animation.walkedDistance = 0;
  }

  animation.blend = Math.min(1, animation.blend + seconds / BLEND_SECONDS[pose]);

  if (character.nextTile) {
    const distance = Math.hypot(character.nextTile.x - character.x, character.nextTile.y - character.y);
    animation.walkedDistance += (seconds / character.stepDuration) * distance;
  }
}

/** The seat that a character is stepping onto, if it is far enough into that step. */
function getSeatAhead({ goal, path, nextTile, stepProgress }: Character) {
  return goal?.seat && nextTile && !path.length && stepProgress > SIT_START ? goal.seat : null;
}

/** How high a seat is right now, because spells can lift it or turn it into another seat. */
function getSeatHeight({ furniture }: Seat): number {
  const [{ type }] = listShownPieces(furniture);

  return (CATALOGUE[type].seatHeight ?? 0) + getFurnitureLift(furniture);
}

/** How high the thing is that someone stands in, such as a teleporter. */
function getStandingHeight({ x, y, nextTile, stepProgress }: Character): number {
  const tile = nextTile && stepProgress > STEP_MIDDLE ? nextTile : { x, y };
  const furniture = tileMaps.solid[tile.y]?.[tile.x];

  if (!furniture) {
    return 0;
  }

  const { liftSteps, standingHeight = 0 } = CATALOGUE[furniture.type];

  return liftSteps?.[furniture.state] ?? standingHeight;
}

/** Keeps the hips at the same height when someone sits down or gets up, and moves them to the right height after that. */
function updateLift(character: Character, seconds: number): void {
  const { animation, seat } = character;
  const isSeated = seat !== null;

  if (isSeated !== animation.isSeated) {
    animation.isSeated = isSeated;
    animation.lift = Math.max(0, animation.lift + (isSeated ? HIP_DIFFERENCE : -HIP_DIFFERENCE));
  }

  const nearbySeat = seat ?? getSeatAhead(character);
  const seatHeight = nearbySeat ? getSeatHeight(nearbySeat) : 0;
  const floorHeight = character.isFlying ? FLYING_HEIGHT : getStandingHeight(character);
  const target = isSeated ? seatHeight : Math.max(floorHeight, seatHeight - HIP_DIFFERENCE);
  animation.lift = moveTowards(animation.lift, target, LIFT_SPEED * seconds);
}

function updateFacing(character: Character, seconds: number): void {
  const { animation, seat } = character;
  const seatAhead = getSeatAhead(character);

  // The layers of a seat only fit someone who faces the same way.
  if (seat) {
    animation.facing = character.facing;

    return;
  }

  const target = seatAhead ? seatAhead.furniture.rotation * 2 : character.facing;
  animation.facing = turnTowards(animation.facing, target, TURN_SPEED * seconds);
}

/** Moves everything forward in time that only matters for how a character looks. */
export function updateAnimation(character: Character, seconds: number): void {
  updatePose(character, seconds);
  updateLift(character, seconds);
  updateFacing(character, seconds);
}

/** How far someone is into a trick on skates, from 0 to 1. It is 0 for everyone who doesn't do one. */
function getTrickProgress({ gesture, gestureUntil }: Character): number {
  return gesture === 'trick' ? Math.max(0, Math.min(1, 1 - (gestureUntil - clock.now) / TRICK_SECONDS)) : 0;
}

/** Which way a character is drawn, as a whole facing (0-7). This can be behind on where it is going. */
export function getShownFacing(character: Character): number {
  const { animation, gesture, nextTile } = character;
  const danceBeat = getDanceBeat(character) % BEATS_PER_DANCE;
  const isTwirling = gesture === 'dance' && !nextTile && danceBeat >= BEATS_PER_DANCE - 1;
  const turnProgress = isTwirling ? danceBeat % 1 : getTrickProgress(character);
  const twirl = Math.floor(turnProgress * FACING_COUNT);

  return (Math.round(animation.facing) + twirl) % FACING_COUNT;
}

/** The part of a pose that a character is in, which goes up by 1 every time that the pose repeats. */
export function getPoseProgress(character: Character): number {
  const { animation, animationTime } = character;

  switch (animation.pose) {
    case 'walk':
      return animation.walkedDistance * 0.72;
    case 'run':
      return animation.walkedDistance * 0.5;
    case 'skate':
      return animation.walkedDistance * 0.24;
    case 'dance':
    case 'danceArmsUp':
      return getDanceBeat(character) / 2;
    case 'wave':
      return animationTime * 2;
    case 'dig':
      return animationTime * DIGS_PER_SECOND;
    case 'fly':
      return character.nextTile ? 0.5 : 0;
    default:
      return 0;
  }
}

/** How far a character is above the floor, in pixels. Someone seated is as high as the seat. */
export function getLift(character: Character): number {
  const { stepProgress, railHeight } = character;

  if (railHeight !== null) {
    return railHeight * Math.min(1, stepProgress / RAIL_END, (1 - stepProgress) / RAIL_END);
  }

  if (isLeaping(character)) {
    return Math.sin(stepProgress * Math.PI) * LEAP_HEIGHT;
  }

  if (isOnBroom(character)) {
    const { lift } = character.animation;

    return lift + Math.sin(character.animationTime * FLYING_BOB_SPEED) * FLYING_BOB * (lift / FLYING_HEIGHT);
  }

  const isSittingDown = getSeatAhead(character) !== null;
  const hopProgress = (stepProgress - SIT_START) / (1 - SIT_START);

  const hopHeight = isSittingDown ? Math.sin(hopProgress * Math.PI) * HOP_HEIGHT : 0;

  const trickHeight = Math.sin(getTrickProgress(character) * Math.PI) * TRICK_HEIGHT;

  return character.animation.lift + hopHeight + trickHeight + getCharmLift(character);
}

/** How far someone on a broom is above the ground, in pixels. It is 0 for everyone else. */
export function getFlyingHeight(character: Character): number {
  return isOnBroom(character) ? getLift(character) : 0;
}
