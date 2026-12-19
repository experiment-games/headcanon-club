import { listBackgroundSteps } from '../rendering/background';
import { roomCanvas } from '../rendering/canvases';
import { listSpriteSteps } from '../rendering/drawList';
import { createJourney, type Journey } from '../rendering/journey';
import { PATH_LENGTH } from '../rendering/journeyPath';
import { createRipple, createRippleFloor, drawTwinkles, type Ripple } from '../rendering/ripple';
import { runSteps, type Step } from '../rendering/steps';
import { getCharacterPosition, view } from '../rendering/view';
import { getContext } from '../drawing/canvas';
import type { Room, Vector } from '../types';
import { player } from '../world/characters';
import { getRoomName } from '../world/rooms';
import { room } from '../world/state';
import { getElement } from './elements';
import { isStartScreenSeen, leaveStartScreen, uncoverFloor } from './startScreen';

// Covers the room while the player goes to another one, and gets that one ready in small steps. Without this, the game
// would stand still for a moment. The first time that the player goes somewhere, they see themselves walk there.

/** How long to work on the new room in each frame, in milliseconds. The rest of the time is for the animation. */
const WORK_DURATION = 9;

/** The size of a low-resolution pixel while the game starts. The start screen has the same. */
const START_SCALE = 3;

/** The shortest time that a walk takes, and how long the player stands at the door before it opens, in seconds. */
const WALK_SECONDS = 1.25;
const DOOR_SECONDS = 0.12;

/** How long the place is shown to someone who asked for less movement. Shorter than this is only a flash. */
const STILL_SECONDS = 0.7;

/** The space between the path and the name of the place, in CSS pixels, and how much the name needs. */
const NAME_MARGIN = 10;
const NAME_SPACE = 64;

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

const screen = getElement('travelScreen');
const canvas = getElement<HTMLCanvasElement>('travelCanvas');
const context = getContext(canvas);
const nameLabel = getElement('travelName');
const toolbar = getElement('toolbar');

type Phase = 'closing' | 'covered' | 'opening';

interface Trip {
  phase: Phase;
  ripple: Ripple;
  /** The size of a low-resolution pixel. It stays the same, also if the new room has another one. */
  scale: number;
  floor: HTMLCanvasElement;
  /** Null for a place where the player has been before, and for the one where the game starts. */
  journey: Journey | null;
  /** What to do before getting the room ready. */
  firstSteps: Step[];
  isStart: boolean;
  /** Null until the old room is covered. */
  steps: Step[] | null;
  doneCount: number;
  /** In seconds since the old room was covered. */
  age: number;
  walked: number;
  arrivedAt: number | null;
}

let trip: Trip | null = null;

const visitedRooms = new WeakSet<Room>();
const arrivalActions: (() => void)[] = [];

/** Where the player is on the canvas, as the middle of a ripple. */
function getPlayerPosition(scale: number): Vector {
  return getCharacterPosition(player).map((position) => (position * view.scale) / scale) as Vector;
}

function setPhase(newTrip: Trip, phase: Phase): void {
  newTrip.phase = phase;
  screen.classList.toggle('opening', phase === 'opening');
}

function fitCanvas(scale: number): void {
  canvas.width = Math.ceil(screen.clientWidth / scale);
  canvas.height = Math.ceil(screen.clientHeight / scale);
  canvas.style.width = `${canvas.width * scale}px`;
  canvas.style.height = `${canvas.height * scale}px`;
  context.imageSmoothingEnabled = false;
}

function createTrip(phase: Phase, scale: number): Trip {
  screen.hidden = false;
  fitCanvas(scale);

  return {
    phase,
    ripple: createRipple(canvas.width, canvas.height, getPlayerPosition(scale), false),
    scale,
    floor: createRippleFloor(canvas.width, canvas.height),
    journey: null,
    firstSteps: [],
    isStart: false,
    steps: null,
    doneCount: 0,
    age: 0,
    walked: 0,
    arrivedAt: null,
  };
}

/** Keeps the picture of the room that the player leaves on the screen, and starts to cover it. */
function coverRoom(): Trip {
  const newTrip = createTrip('closing', view.scale);
  context.drawImage(roomCanvas, 0, 0);

  return newTrip;
}

/** Gets the game ready behind the start screen, and then the room that the player starts in. */
export function startFirstTrip(firstSteps: Step[]): void {
  trip = { ...createTrip('covered', START_SCALE), firstSteps, isStart: true };
  context.drawImage(trip.floor, 0, 0);
  uncoverFloor();
}

/**
 * Starts to cover the room that the player leaves. Call this before they are in the other one. Someone can also change
 * their mind on the way.
 */
export function startTrip(destination: Room): void {
  visitedRooms.add(room);

  if (!trip || trip.phase === 'opening') {
    trip = coverRoom();
  }

  const journey = visitedRooms.has(destination) ? null : createJourney(destination);
  const firstSteps = journey?.steps ?? [];
  Object.assign(trip, {
    journey,
    firstSteps,
    isStart: false,
    steps: null,
    doneCount: 0,
    age: 0,
    walked: 0,
    arrivedAt: null,
  });
  setPhase(trip, trip.phase);
  nameLabel.textContent = getRoomName(destination);
  nameLabel.classList.remove('shown');
}

/** Does something once the player can see where they are, which is now if they aren't on their way. */
export function afterTrip(action: () => void): void {
  if (trip && trip.phase !== 'opening') {
    arrivalActions.push(action);
  } else {
    action();
  }
}

/** Walks on as far as the room is ready, but never faster than a person can. */
function walk(currentTrip: Trip, seconds: number): boolean {
  const { steps, doneCount, walked } = currentTrip;
  const readyLength = steps?.length ? (doneCount / steps.length) * PATH_LENGTH : 0;
  const newWalked = Math.min(Math.max(walked, readyLength), walked + (seconds / WALK_SECONDS) * PATH_LENGTH);
  currentTrip.walked = newWalked;

  return newWalked > walked;
}

function drawJourney(currentTrip: Trip, journey: Journey, isWalking: boolean): void {
  const { age, scale, walked, doneCount } = currentTrip;

  // Nothing of it exists before its own steps are done, which come first.
  if (doneCount < journey.steps.length) {
    return;
  }

  const isStill = reducedMotion.matches;
  const size = { width: canvas.width, height: canvas.height - Math.ceil(NAME_SPACE / scale) };

  const bottom = journey.draw(context, size, {
    walked: isStill ? PATH_LENGTH : walked,
    isWalking: isWalking && !isStill,
    age: isStill ? Infinity : age,
  });

  if (!nameLabel.classList.contains('shown')) {
    nameLabel.style.top = `${Math.min(bottom * scale + NAME_MARGIN, toolbar.offsetTop - NAME_SPACE)}px`;
    nameLabel.classList.add('shown');
  }
}

function drawCovered(currentTrip: Trip, isWalking: boolean): void {
  const { floor, journey, age } = currentTrip;
  context.drawImage(floor, 0, 0);

  if (!reducedMotion.matches) {
    drawTwinkles(context, canvas.width, canvas.height, age);
  }

  if (journey) {
    drawJourney(currentTrip, journey, isWalking);
  }
}

/** Whether the player has seen enough of the way there. */
function isAtDoor(currentTrip: Trip): boolean {
  const { journey, walked, age, isStart } = currentTrip;

  if (isStart) {
    return isStartScreenSeen();
  }

  if (!journey) {
    return true;
  }

  if (reducedMotion.matches) {
    return age >= STILL_SECONDS;
  }

  if (walked >= PATH_LENGTH) {
    currentTrip.arrivedAt ??= age;
  }

  return currentTrip.arrivedAt !== null && age - currentTrip.arrivedAt >= DOOR_SECONDS;
}

function openRoom(currentTrip: Trip): void {
  const { scale } = currentTrip;
  visitedRooms.add(room);
  setPhase(currentTrip, 'opening');
  nameLabel.classList.remove('shown');
  currentTrip.ripple = createRipple(canvas.width, canvas.height, getPlayerPosition(scale), true);

  if (currentTrip.isStart) {
    leaveStartScreen();
  }

  for (const action of arrivalActions.splice(0)) {
    action();
  }

  if (reducedMotion.matches) {
    endTrip();
  }
}

function endTrip(): void {
  trip = null;
  screen.hidden = true;
}

/** Gets the room ready while it is covered. */
function prepareRoom(currentTrip: Trip, seconds: number): void {
  currentTrip.steps ??= [...currentTrip.firstSteps, ...listBackgroundSteps(), ...listSpriteSteps()];
  currentTrip.doneCount = runSteps(currentTrip.steps, currentTrip.doneCount, WORK_DURATION);
  currentTrip.age += seconds;
  const isWalking = walk(currentTrip, seconds);
  drawCovered(currentTrip, isWalking);

  if (currentTrip.doneCount === currentTrip.steps.length && isAtDoor(currentTrip)) {
    openRoom(currentTrip);
  }
}

/** Fits the cover to another size of the window, without what is left of a ripple. */
function refit(currentTrip: Trip): void {
  if (currentTrip.phase === 'opening') {
    endTrip();

    return;
  }

  fitCanvas(currentTrip.scale);
  currentTrip.floor = createRippleFloor(canvas.width, canvas.height);
  nameLabel.classList.remove('shown');
  setPhase(currentTrip, 'covered');
}

function hasOtherSize({ scale }: Trip): boolean {
  return (
    canvas.width !== Math.ceil(screen.clientWidth / scale) || canvas.height !== Math.ceil(screen.clientHeight / scale)
  );
}

/** Goes on with the trip, if there is one. Returns whether the room can't be seen yet. Called every frame. */
export function updateTravelScreen(seconds: number): boolean {
  if (trip && hasOtherSize(trip)) {
    refit(trip);
  }

  if (!trip) {
    return false;
  }

  if (trip.phase === 'closing') {
    if (reducedMotion.matches || trip.ripple.draw(context, seconds)) {
      setPhase(trip, 'covered');
    }
  } else if (trip.phase === 'covered') {
    prepareRoom(trip, seconds);
  } else if (trip.ripple.draw(context, seconds)) {
    endTrip();
  }

  return trip !== null && trip.phase !== 'opening';
}
