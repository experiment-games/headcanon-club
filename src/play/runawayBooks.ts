import { texts } from '../languages/texts';
import { type MagicShape, SHAPES } from '../magic/shapes';
import { pickRandom, randomBelow } from '../random';
import { playBlip, playSlide } from '../sound';
import type { Furniture, Point3D } from '../types';
import { player, pointWandAt } from '../world/characters';
import { castleHall, clock, room } from '../world/state';
import type { Activity, FlyingProp } from './activity';
import { countMistake, getCurrentEase } from './challenge';
import { completeTask } from './completeTask';
import { showEffect } from './effects';
import { type EaseRange, type Level, pickByEase } from './level';
import { play } from './playState';

// Books fly off the shelves, on their way to the door. Each has a row of shapes above it. The player draws the first one
// with the wand, which counts for every book that has it in front. A book without any shapes left goes back to its shelf.
// On a small screen, the view follows one book. The shapes of the others wait at the edge, where a tap picks that book.

/** What a level asks for: how many shapes a book has, and which ones there are. */
const LEVEL_SHAPES: Record<Level, { count: number; shapes: MagicShape[] }> = {
  easy: { count: 2, shapes: ['across', 'down', 'circle', 'hill'] },
  medium: { count: 3, shapes: ['across', 'down', 'circle', 'hill', 'valley', 'wave'] },
  hard: { count: 4, shapes: ['across', 'down', 'circle', 'hill', 'valley', 'wave', 'bolt'] },
  veryHard: { count: 5, shapes: ['across', 'down', 'circle', 'hill', 'valley', 'wave', 'bolt', 'spiral'] },
};

/** How long a book takes to get to the door. */
const FLIGHT_SECONDS: EaseRange = { veryHard: 15, hard: 20, medium: 30, easy: 44 };

/** How long it takes before the next book flies up, and how soon that can be if there are none left. */
const BOOK_SECONDS = 7;
const SHORTEST_BOOK_SECONDS = 2.5;
const FIRST_BOOK_SECONDS = 1;

const RETURN_SECONDS = 0.8;
const FLAPS_PER_SECOND = 7;

const SHELF_HEIGHT = 40;
const DOOR_FLY_HEIGHT = 26;
const HALL_HEIGHT = 34;

/** How far from the middle of the hall books turn towards the door, in tiles. */
const DETOUR = 3.5;

const BOB_HEIGHT = 4;

/** The middle of a book and the shapes above it, above its bottom, in pixels. */
const SIGHT_HEIGHT = 12;

interface Book {
  id: number;
  shelf: Furniture;
  /** What still has to be drawn, in this order. */
  shapes: MagicShape[];
  /** The point that it bends towards on its way to the door. */
  detour: Point3D;
  /** How far it is on its way, from 0 to 1. */
  progress: number;
  /** Where it was when it got sent back, and how far it is on its way to the shelf. */
  turnedAt: Point3D | null;
  returnProgress: number;
  /** Keeps books from flapping at the same time. */
  phase: number;
}

let books: Book[] = [];
let secondsSinceBook = 0;
let nextId = 0;

/** What the view follows when not every book fits on the screen. */
let watched: Book | null = null;

function listShelves(): Furniture[] {
  return room.furniture.filter(({ type }) => type === 'shelf');
}

function getShelfPoint({ x, y }: Furniture): Point3D {
  return { x: x + 0.5, y: y + 0.5, z: SHELF_HEIGHT };
}

function getDoorPoint(): Point3D {
  const { x, y } = room.shape.door;

  return { x: x + 0.1, y: y + 0.5, z: DOOR_FLY_HEIGHT };
}

function mixPoints(from: Point3D, to: Point3D, amount: number): Point3D {
  return {
    x: from.x + (to.x - from.x) * amount,
    y: from.y + (to.y - from.y) * amount,
    z: from.z + (to.z - from.z) * amount,
  };
}

/** Where a book is, without its bobbing. */
function getFlightPoint({ shelf, detour, progress, turnedAt, returnProgress }: Book): Point3D {
  const start = getShelfPoint(shelf);

  if (turnedAt) {
    return mixPoints(turnedAt, start, returnProgress);
  }

  return mixPoints(mixPoints(start, detour, progress), mixPoints(detour, getDoorPoint(), progress), progress);
}

function getSight(book: Book): Point3D {
  const point = getFlightPoint(book);

  return { ...point, z: point.z + SIGHT_HEIGHT };
}

function getBookPoint(book: Book): Point3D {
  const point = getFlightPoint(book);

  return { ...point, z: point.z + Math.sin(clock.now * 3 + book.phase) * BOB_HEIGHT };
}

/** Picks shapes at random, but never the same one twice in a row. */
function createShapes(): MagicShape[] {
  const { count, shapes } = LEVEL_SHAPES[play.level];
  const picked: MagicShape[] = [];

  for (let i = 0; i < count; i++) {
    picked.push(pickRandom(shapes.filter((shape) => shape !== picked.at(-1))));
  }

  return picked;
}

function releaseBook(): void {
  const freeShelves = listShelves().filter((shelf) => !books.some((book) => book.shelf === shelf));

  if (!freeShelves.length) {
    return;
  }

  const { width, depth } = room.shape;
  const getDetour = (middle: number) => middle + (Math.random() - 0.5) * 2 * DETOUR;

  books.push({
    id: nextId++,
    shelf: pickRandom(freeShelves),
    shapes: createShapes(),
    detour: { x: getDetour(width / 2), y: getDetour(depth / 2), z: HALL_HEIGHT },
    progress: 0,
    turnedAt: null,
    returnProgress: 0,
    phase: randomBelow(10),
  });
  secondsSinceBook = 0;
  playBlip(440, 0.06);
}

function listRunaways(): Book[] {
  return books.filter(({ turnedAt }) => !turnedAt);
}

/** Keeps following the same book until it is sent back or gets away, and then the one that is closest to the door. */
function updateWatched(): void {
  if (!watched || !listRunaways().includes(watched)) {
    watched = listRunaways().sort((first, second) => second.progress - first.progress)[0] ?? null;
  }
}

function watchBook(id: number): boolean {
  watched = listRunaways().find((book) => book.id === id) ?? watched;

  return watched?.id === id;
}

/** Crosses off a shape of every book that has it in front. A shape that nobody needs does nothing, so guessing is fine. */
function drawShape(shape: MagicShape | null): boolean {
  const hitBooks = listRunaways().filter(({ shapes }) => shapes[0] === shape);

  for (const book of hitBooks) {
    book.shapes.shift();

    if (!book.shapes.length) {
      book.turnedAt = getBookPoint(book);
      completeTask();
    }
  }

  if (hitBooks.length) {
    pointWandAt(player, getFlightPoint(hitBooks[0]));
    playSlide(440, 880, 0.15);
    updateWatched();
  }

  return hitBooks.length > 0;
}

function updateBook(book: Book, seconds: number): void {
  if (book.turnedAt) {
    book.returnProgress += seconds / RETURN_SECONDS;

    if (book.returnProgress >= 1) {
      books = books.filter((other) => other !== book);
      showEffect(book.shelf, 'star');
    }

    return;
  }

  book.progress += seconds / pickByEase(FLIGHT_SECONDS, getCurrentEase());

  if (book.progress >= 1) {
    books = books.filter((other) => other !== book);
    playSlide(330, 165, 0.3);
    countMistake();
  }
}

function update(seconds: number): void {
  if (play.activity !== RUNAWAY_BOOKS) {
    return;
  }

  books.forEach((book) => updateBook(book, seconds));
  secondsSinceBook += seconds;

  if (secondsSinceBook > (listRunaways().length ? BOOK_SECONDS : SHORTEST_BOOK_SECONDS)) {
    releaseBook();
  }

  updateWatched();
}

function createFlyingBook(book: Book): FlyingProp {
  const isUp = Math.floor(clock.now * FLAPS_PER_SECOND + book.phase) % 2 === 0;

  return {
    ...getBookPoint(book),
    id: book.id,
    prop: isUp ? 'bookWingsUp' : 'bookWingsDown',
    icons: book.turnedAt ? [] : book.shapes.map((shape) => SHAPES[shape].icon),
  };
}

export const RUNAWAY_BOOKS: Activity = {
  id: 'runawayBooks',
  name: texts.activities.runawayBooks.name,
  icon: 'runawayBook',
  group: 'game',
  hint: texts.activities.runawayBooks.hint,
  countIcon: 'runawayBook',
  countLabel: texts.activities.runawayBooks.countLabel,
  coinsPerLevel: { easy: 1, medium: 1, hard: 2, veryHard: 2 },
  home: castleHall,
  startsAt: 'shelf',
  start() {
    books = [];
    watched = null;
    secondsSinceBook = SHORTEST_BOOK_SECONDS - FIRST_BOOK_SECONDS;
  },
  stop() {
    books = [];
    watched = null;
  },
  update,
  // A shelf starts the game, but not again while it is going on.
  clickFurniture: ({ type }) => type === 'shelf',
  drawShape,
  listShapes: () => LEVEL_SHAPES[play.level].shapes,
  listFlyingProps: () => books.map(createFlyingBook),
  listSights: () => listRunaways().map(getSight),
  getMainSight: () => watched && getSight(watched),
  clickFlyingProp: watchBook,
};
