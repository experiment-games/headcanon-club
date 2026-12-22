import { projectPoint } from '../drawing/pixels';
import { CATALOGUE } from '../furniture/catalogue';
import type { Surroundings } from '../furniture/definition';
import { getCoveredTiles } from '../furniture/geometry';
import { getMiddle } from '../furniture/middle';
import { getSurroundings } from '../rendering/surroundings';
import { BEAT_SECONDS } from '../sound';
import type { Character, Furniture, Room, Vector, Wire } from '../types';
import { player } from '../world/characters';
import { useFurniture } from '../world/furnitureActions';
import { findPublicRoom } from '../world/publicRooms';
import { clock, room } from '../world/state';
import { layPublicWires, listWiresFrom } from './wires';

// A spark does what a hand does: whatever it reaches does what it also does when someone touches it. Then it goes on along
// the next wires, so that a single lever can start a whole machine.

/** A spark takes a beat of the music for this many tiles, so that players can make a rhythm out of distances. */
const TILES_PER_BEAT = 4;
const SHORTEST_TRAVEL_SECONDS = BEAT_SECONDS / 4;

/** How many pieces a spark can pass. Without a limit, it would run in a circle forever. */
export const LONGEST_JOURNEY = 80;

/** How many sparks there can be in a room. */
export const MOST_SPARKS = 80;

/**
 * How long a piece rests after it did something. Something that flashes quickly can make people ill, and confetti should
 * stay something special.
 */
export const REST_SECONDS = 0.5;
const QUICK_REST_SECONDS = 0.1;

export interface Spark {
  wire: Wire;
  startedAt: number;
  arrivesAt: number;
  /** How many pieces it has passed. */
  passed: number;
}

/** How a piece made it lighter or darker somewhere. */
interface LightChange {
  /** In pixels on the screen, from the corner of the room. Null for the music, which changes the light of the whole room. */
  middle: Vector | null;
  /** In pixels. */
  reach: number;
  isBrighter: boolean;
  at: number;
}

/** A spark that stays in a piece for a moment, such as an hourglass. */
interface HeldSpark {
  furniture: Furniture;
  wires: Wire[];
  until: number;
  passed: number;
}

let sparks: Spark[] = [];
let heldSparks: HeldSpark[] = [];
/** Those of the last moment, while the pieces nearby rest. */
let lightChanges: LightChange[] = [];
let sparksRoom: Room | null = null;
let lastBeat = 0;

/** What people are on, to notice who steps or sits on something. */
let busyPieces = new Set<Furniture>();

/** The last spark in each piece, and when it last did something. */
const arrivals = new WeakMap<Furniture, { from: Furniture; at: number }>();
const lastUses = new WeakMap<Furniture, number>();

export function listSparks(): readonly Spark[] {
  return sparks;
}

/** Whether there is a spark in a piece that has to wait there. */
export function isHoldingSpark(furniture: Furniture): boolean {
  return heldSparks.some((held) => held.furniture === furniture);
}

/** How long ago a spark came into a piece, in seconds. */
export function getSparkAge(furniture: Furniture): number {
  return clock.now - (arrivals.get(furniture)?.at ?? -Infinity);
}

function getTravelSeconds({ from, to }: Wire): number {
  const [start, end] = [getMiddle(from), getMiddle(to)];
  const tiles = Math.hypot(end.x - start.x, end.y - start.y);

  return Math.max(SHORTEST_TRAVEL_SECONDS, (tiles / TILES_PER_BEAT) * BEAT_SECONDS);
}

function sendAlong(wires: Wire[], passed: number): void {
  if (passed > LONGEST_JOURNEY) {
    return;
  }

  for (const wire of wires.slice(0, MOST_SPARKS - sparks.length)) {
    sparks.push({ wire, startedAt: clock.now, arrivesAt: clock.now + getTravelSeconds(wire), passed });
  }
}

function sendSparksFrom(furniture: Furniture): void {
  sendAlong(listWiresFrom(furniture), 1);
}

/** Whether a piece did something too recently to do it again. */
function isResting(furniture: Furniture, restSeconds: number): boolean {
  return clock.now - (lastUses.get(furniture) ?? -Infinity) < restSeconds;
}

function isLit(furniture: Furniture, surroundings: Surroundings): boolean {
  return Boolean(CATALOGUE[furniture.type].getLight?.(furniture, surroundings));
}

/** Where a piece is on the screen, in pixels, from the corner of the room. */
function getScreenMiddle(furniture: Furniture): Vector {
  const { x, y } = getMiddle(furniture);

  return projectPoint([0, 0], x, y);
}

/** How far the light of a piece can reach, in whichever state, and with or without music. */
function getReach(furniture: Furniture): number {
  const { getLight, stateCount = 1 } = CATALOGUE[furniture.type];
  const surroundings = getSurroundings();
  const radii = Array.from({ length: stateCount }, (_state, state) =>
    [false, true].map((musicOn) => getLight?.({ ...furniture, state }, { ...surroundings, musicOn })?.radius ?? 0),
  );

  return Math.max(0, ...radii.flat());
}

/**
 * Whether a piece would undo the light that another one just changed in the same place. Each piece rests on its own, so
 * without this, pieces that take turns could flash quickly together, such as jukeboxes that all switch the same music.
 * What changes at the same moment never shows in between.
 */
function wouldFlash(furniture: Furniture): boolean {
  if (!CATALOGUE[furniture.type].getLight) {
    return false;
  }

  const isBrighter = !isLit(furniture, getSurroundings());
  const middle = getScreenMiddle(furniture);
  const reach = getReach(furniture);

  return lightChanges.some(
    (change) =>
      change.isBrighter !== isBrighter &&
      change.at < clock.now &&
      clock.now - change.at < REST_SECONDS &&
      (change.middle === null ||
        Math.hypot(change.middle[0] - middle[0], change.middle[1] - middle[1]) < change.reach + reach),
  );
}

/** Uses a piece, and remembers how that changed the light. Returns false if the piece does nothing. */
function use(furniture: Furniture): boolean {
  const wasMusicOn = room.musicOn;
  const wasLit = isLit(furniture, getSurroundings());

  if (!useFurniture(furniture, player)) {
    return false;
  }

  lastUses.set(furniture, clock.now);

  if (room.musicOn !== wasMusicOn) {
    lightChanges.push({ middle: null, reach: 0, isBrighter: room.musicOn, at: clock.now });
  } else if (isLit(furniture, getSurroundings()) !== wasLit) {
    const [middle, reach] = [getScreenMiddle(furniture), getReach(furniture)];
    lightChanges.push({ middle, reach, isBrighter: !wasLit, at: clock.now });
  }

  return true;
}

/**
 * Has the player touch a piece, and sends sparks from it, unless a touch only sets what it does with them. Only what gives
 * light has to rest in between, so that a hand can quickly go through the notes of a chime. Returns false if the piece does
 * nothing.
 */
export function touchByHand(furniture: Furniture): boolean {
  const { getLight, onSpark } = CATALOGUE[furniture.type];

  if (getLight && (isResting(furniture, REST_SECONDS) || wouldFlash(furniture))) {
    return true;
  }

  if (!use(furniture)) {
    return false;
  }

  if (!onSpark) {
    sendSparksFrom(furniture);
  }

  return true;
}

/** Has a spark do what a touch does, if it isn't too soon. */
function touchBySpark(furniture: Furniture): void {
  const { interaction, isQuick } = CATALOGUE[furniture.type];

  if (interaction && !isResting(furniture, isQuick ? QUICK_REST_SECONDS : REST_SECONDS) && !wouldFlash(furniture)) {
    use(furniture);
  }
}

/** Does what a spark does at the end of its wire, and sends it on from there. */
function arrive({ wire: { from, to }, passed }: Spark): void {
  const { onSpark } = CATALOGUE[to.type];
  const wires = listWiresFrom(to);
  const previousFrom = arrivals.get(to)?.from ?? null;
  arrivals.set(to, { from, at: clock.now });

  if (!onSpark) {
    touchBySpark(to);
    sendAlong(wires, passed + 1);

    return;
  }

  const { isStopped, heldBeats = 0, way } = onSpark({ furniture: to, from, previousFrom });
  const chosenWires = way === undefined ? wires : wires.filter((_wire, i) => i % 2 === way);

  if (isStopped) {
    return;
  }

  if (heldBeats > 0) {
    const until = clock.now + heldBeats * BEAT_SECONDS;
    heldSparks.push({ furniture: to, wires: chosenWires, until, passed: passed + 1 });
  } else {
    sendAlong(chosenWires, passed + 1);
  }
}

/** Whether someone is on a plate, also if they only walk over it. */
function isOn({ x, y, isFlying }: Character, plate: Furniture): boolean {
  const tiles = getCoveredTiles(CATALOGUE[plate.type], plate.x, plate.y, plate.rotation);

  return !isFlying && tiles.some((tile) => tile.x === x && tile.y === y);
}

function listPressedPlates(): Furniture[] {
  const plates = room.furniture.filter(({ type }) => CATALOGUE[type].isFloorPlate);

  return plates.filter((plate) => {
    const isPressed = room.characters.some((character) => isOn(character, plate));
    plate.state = isPressed ? 1 : 0;

    return isPressed;
  });
}

/** Sends a spark from everything that someone steps on or sits down on. */
function updatePeople(): void {
  const seats = room.characters.flatMap(({ seat }) => seat?.furniture ?? []);
  const newBusyPieces = new Set([...listPressedPlates(), ...seats]);
  [...newBusyPieces].filter((piece) => !busyPieces.has(piece)).forEach(sendSparksFrom);
  busyPieces = newBusyPieces;
}

/** Sends the sparks of everything that does so by itself, in time with the music. */
function updateClocks(): void {
  for (const furniture of room.furniture) {
    const beats = CATALOGUE[furniture.type].getSparkBeats?.(furniture.state);

    if (beats && Math.floor(clock.beat / beats) !== Math.floor(lastBeat / beats)) {
      sendSparksFrom(furniture);
    }
  }

  lastBeat = clock.beat;
}

/** Starts again without sparks in another room. Whoever is already on something there doesn't count as new. */
function enterRoom(): void {
  if (sparksRoom && findPublicRoom(sparksRoom)) {
    layPublicWires(sparksRoom);
  }

  sparksRoom = room;
  sparks = [];
  heldSparks = [];
  lightChanges = [];
  lastBeat = clock.beat;
  busyPieces = new Set([...listPressedPlates(), ...room.characters.flatMap(({ seat }) => seat?.furniture ?? [])]);
}

/** Whether a wire is still there. Both of its ends can be moved while a spark is on its way. */
function isConnected({ from, to }: Wire): boolean {
  return room.wires.some((wire) => wire.from === from && wire.to === to) && room.furniture.includes(to);
}

/** Moves all sparks forward in time. Called every frame. */
export function updateSparks(): void {
  if (room !== sparksRoom) {
    enterRoom();
  }

  lightChanges = lightChanges.filter(({ at }) => clock.now - at < REST_SECONDS);
  updatePeople();
  updateClocks();

  sparks = sparks.filter(({ wire }) => isConnected(wire));
  const arrived = sparks.filter(({ arrivesAt }) => clock.now >= arrivesAt);
  const released = heldSparks.filter(({ until }) => clock.now >= until);
  sparks = sparks.filter((spark) => !arrived.includes(spark));
  heldSparks = heldSparks.filter((held) => !released.includes(held));
  released.forEach(({ wires, passed }) => sendAlong(wires.filter(isConnected), passed));
  arrived.forEach(arrive);
}
