import { texts } from '../languages/texts';
import { pickRandom } from '../random';
import { playBlip, playSlide } from '../sound';
import type { AnimalLook, Character, Furniture, Point } from '../types';
import { addCharacter, isStandingStill, leapTo, player, walkTo, wave } from '../world/characters';
import { STRAIGHT_DIRECTIONS } from '../world/pathfinding';
import { isInsideRoom } from '../world/room';
import { getGround, isWater } from '../world/roomShapes';
import { clock, pirateCove, room, tileMaps } from '../world/state';
import type { Activity, Marker } from './activity';
import { walkToStation } from './carrying';
import { completeTask } from './completeTask';
import { showEffect } from './effects';
import { isNewTo, play } from './playState';
import { createWishTimer } from './wishes';

// Young turtles that come out of their nests follow the player, who brings them to the big turtle at the sea. Eggs wait
// as long as needed, and a turtle that nobody leads finds the way by itself.

const NEST_TYPE = 'turtleNest';
const BIG_TURTLE_TYPE = 'bigTurtle';
const OPEN = 1;

const SEA_COLOUR = '#5ef2ff';
const DIG_SECONDS = 1.3;

/** Seconds per step. The player has to wait for them now and then. */
const STEP_SECONDS = 0.38;

/** How far from the big turtle the sea is close enough, and from where the young ones hurry there, in tiles. */
const SHORE_REACH = 3;
const HURRY_DISTANCE = 2.6;

const LEAP_DISTANCE = 2;
const SWIM_DISTANCE = 5;

/** How many places of the player are remembered, for a row of turtles to follow. */
const TRAIL_LENGTH = 30;

const NEST_HEIGHT = 16;
const BIG_TURTLE_HEIGHT = 46;

const NAMES = ['Dot', 'Peanut', 'Bean', 'Wiggle', 'Sprout', 'Bubble', 'Crumb', 'Pip'];

const LOOKS: AnimalLook[] = [
  ['#8fcf7a', '#3f9c8c'],
  ['#a5d76a', '#e08a3c'],
  ['#7fcfb4', '#7b6cf6'],
  ['#9bd07e', '#d96b8f'],
].map(([skin, shell]) => ({
  species: 'turtle',
  fur: skin,
  light: '#f3e2b3',
  ears: skin,
  eyes: '#2a2740',
  collar: shell,
}));

interface YoungTurtle {
  character: Character;
  nest: Furniture;
  /** Whether it goes to the sea by itself now, because it is close enough or nobody leads it. */
  isGoingHome: boolean;
}

/** The nests that are ready to open. */
let readyNests: Furniture[] = [];

let turtles: YoungTurtle[] = [];

/** The nest that the player is opening, and when that is done. */
let digging: { nest: Furniture; until: number } | null = null;

/** Where the player was, up to now. */
let trail: Point[] = [];

function isSameTile(first: Point, second: Point): boolean {
  return first.x === second.x && first.y === second.y;
}

function getDistance(first: Point, second: Point): number {
  return Math.hypot(first.x - second.x, first.y - second.y);
}

function findBigTurtle(): Furniture | undefined {
  return pirateCove.furniture.find(({ type }) => type === BIG_TURTLE_TYPE);
}

function isSea({ x, y }: Point): boolean {
  return isWater(getGround(pirateCove.shape, x, y));
}

/** Which way the sea is from a tile next to it. */
function findSeaDirection({ x, y }: Point): Point | undefined {
  return STRAIGHT_DIRECTIONS.map(([stepX, stepY]) => ({ x: stepX, y: stepY })).find((step) =>
    isSea({ x: x + step.x, y: y + step.y }),
  );
}

/** The tiles at the water next to the big turtle, where the young ones go in. */
function listShore(): Point[] {
  const bigTurtle = findBigTurtle();

  if (!bigTurtle) {
    return [];
  }

  const tiles: Point[] = [];

  for (let y = bigTurtle.y - SHORE_REACH; y <= bigTurtle.y + SHORE_REACH; y++) {
    for (let x = bigTurtle.x - SHORE_REACH; x <= bigTurtle.x + SHORE_REACH; x++) {
      if (isInsideRoom(x, y) && !tileMaps.solid[y][x] && findSeaDirection({ x, y })) {
        tiles.push({ x, y });
      }
    }
  }

  return tiles;
}

function findNearestShore(from: Point): Point | undefined {
  return listShore().toSorted((first, second) => getDistance(from, first) - getDistance(from, second))[0];
}

function listFollowers(): YoungTurtle[] {
  return turtles.filter(({ isGoingHome }) => !isGoingHome);
}

function remove(turtle: YoungTurtle): void {
  turtles = turtles.filter((other) => other !== turtle);
  pirateCove.characters = pirateCove.characters.filter((character) => character !== turtle.character);
}

/** Swims on in a straight line, and dives away. */
function swimAway(turtle: YoungTurtle, step: Point): void {
  const { character } = turtle;

  for (let i = 1; i <= SWIM_DISTANCE; i++) {
    const tile = { x: character.x + step.x * i, y: character.y + step.y * i };

    if (!isSea(tile)) {
      break;
    }

    character.path.push(tile);
  }

  character.goal = {
    onArrive() {
      showEffect(character, 'water');
      remove(turtle);
    },
  };
}

function leapIntoSea(turtle: YoungTurtle): void {
  const { character, nest } = turtle;
  const step = findSeaDirection(character);

  if (!step) {
    remove(turtle);

    return;
  }

  const getTile = (distance: number) => ({ x: character.x + step.x * distance, y: character.y + step.y * distance });
  leapTo(character, isSea(getTile(LEAP_DISTANCE)) ? getTile(LEAP_DISTANCE) : getTile(1));

  character.goal = {
    onArrive() {
      nest.state = 0;
      showEffect(character, 'heart');
      playSlide(500, 880, 0.25);
      swimAway(turtle, step);

      if (play.activity === TURTLE_BEACH) {
        completeTask();
      }
    },
  };
}

function goHome(turtle: YoungTurtle): void {
  const { character } = turtle;
  const shore = findNearestShore(character);
  turtle.isGoingHome = true;

  if (shore) {
    walkTo(character, shore.x, shore.y, { onArrive: () => leapIntoSea(turtle) });
  } else {
    remove(turtle);
  }
}

/** Goes to where the player was a moment ago. Every next one in the row keeps a bit more distance. */
function follow({ character }: YoungTurtle, index: number): void {
  const target = trail.at(-2 - index) ?? trail[0];

  if (target && !character.path.length && !character.gesture && !isSameTile(character.nextTile ?? character, target)) {
    walkTo(character, target.x, target.y);
  }
}

function updateTrail(): void {
  const { x, y } = player.nextTile ?? player;
  const last = trail.at(-1);

  if (!last || !isSameTile(last, { x, y })) {
    trail.push({ x, y });
    trail.splice(0, trail.length - TRAIL_LENGTH);
  }
}

function hatch(nest: Furniture): void {
  readyNests = readyNests.filter((other) => other !== nest);
  nest.state = OPEN;

  const takenNames = turtles.map(({ character }) => character.name);
  const character = addCharacter({
    kind: 'animal',
    name: pickRandom(NAMES.filter((name) => !takenNames.includes(name))),
    x: nest.x,
    y: nest.y,
    facing: (player.facing + 4) % 8,
    animal: pickRandom(LOOKS),
    baseStepDuration: STEP_SECONDS,
    // It only goes where the player leads it.
    thinkDelay: Infinity,
  });
  turtles.push({ character, nest, isGoingHome: false });
  wave(character);
  showEffect(character, 'heart');
  playBlip(780, 0.12);
}

function stopDigging(): void {
  if (digging) {
    digging = null;
    player.heldProp = null;
    player.gesture = null;
  }
}

function startDigging(nest: Furniture): void {
  if (readyNests.includes(nest)) {
    digging = { nest, until: clock.now + DIG_SECONDS };
    Object.assign(player, { heldProp: 'shovel', gesture: 'dig', gestureUntil: digging.until, animationTime: 0 });
  }
}

/** Opens a nest, unless the player walks away from it. */
function updateDigging(): void {
  if (!digging) {
    return;
  }

  const { nest, until } = digging;

  if (!isStandingStill(player)) {
    digging = null;
    player.heldProp = null;
  } else if (clock.now >= until) {
    stopDigging();
    hatch(nest);
  }
}

function addReadyNest(): boolean {
  const quietNests = room.furniture.filter(
    (piece) => piece.type === NEST_TYPE && piece.state !== OPEN && !readyNests.includes(piece),
  );

  if (!quietNests.length) {
    return false;
  }

  readyNests.push(pickRandom(quietNests));

  return true;
}

const nestTimer = createWishTimer(addReadyNest);

/** Where to go: to the nests, and with turtles to the big one at the sea. */
function listMarkers(): Marker[] {
  const isLearning = isNewTo(TURTLE_BEACH) && !digging;
  const hasFollowers = listFollowers().length > 0;
  const bigTurtle = findBigTurtle();

  const nestMarkers = readyNests.map((nest, i): Marker => ({
    target: nest,
    icon: 'egg',
    kind: 'wish',
    height: NEST_HEIGHT,
    hasArrow: isLearning && !hasFollowers && i === 0,
  }));

  return hasFollowers && bigTurtle
    ? [
        ...nestMarkers,
        { target: bigTurtle, icon: 'turtle', kind: 'source', height: BIG_TURTLE_HEIGHT, hasArrow: isLearning },
      ]
    : nestMarkers;
}

export const TURTLE_BEACH: Activity = {
  id: 'turtleBeach',
  name: texts.activities.turtleBeach.name,
  icon: 'turtle',
  group: 'help',
  hint: texts.activities.turtleBeach.hint,
  countIcon: 'heart',
  countLabel: texts.activities.turtleBeach.countLabel,
  home: pirateCove,
  startsAt: BIG_TURTLE_TYPE,

  start() {
    trail = [];
    nestTimer.start();
  },

  /** The young turtles go on to the sea, which isn't far. */
  stop() {
    readyNests = [];
    stopDigging();
    listFollowers().forEach(goHome);
  },

  clear() {
    turtles.forEach(remove);

    for (const { nest } of [...turtles]) {
      nest.state = 0;
    }

    turtles = [];
    pirateCove.furniture.filter(({ type }) => type === NEST_TYPE).forEach((nest) => (nest.state = 0));
  },

  update(seconds) {
    if (play.activity !== TURTLE_BEACH) {
      return;
    }

    updateTrail();
    updateDigging();
    nestTimer.update(seconds, readyNests.length + turtles.length);
    const shore = listShore();

    listFollowers().forEach((turtle, i) => {
      const { character } = turtle;
      const isClose = shore.some((tile) => getDistance(tile, character) <= HURRY_DISTANCE);

      if (isClose && !character.gesture) {
        goHome(turtle);
      } else {
        follow(turtle, i);
      }
    });
  },

  clickFurniture(furniture) {
    if (furniture.type === NEST_TYPE && readyNests.includes(furniture)) {
      walkToStation(furniture, () => startDigging(furniture));

      return true;
    }

    if (furniture.type === BIG_TURTLE_TYPE) {
      const shore = findNearestShore(player);

      if (shore && listFollowers().length) {
        walkTo(player, shore.x, shore.y);
      } else {
        showEffect(furniture, 'heart');
      }

      return true;
    }

    return false;
  },

  listMarkers,
  listLitTiles: () => (listFollowers().length ? listShore().map((tile) => ({ tile, colour: SEA_COLOUR })) : []),
};
