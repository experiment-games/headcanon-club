import { BODY_SHAPES } from '../../avatar/bodyShapes';
import { HAIR_STYLES, LOOK_COLOURS } from '../../avatar/looks';
import { createRandomName } from '../../chat/names';
import { createRandomClothes } from '../../clothing/wardrobe';
import { pickRandom, randomBelow } from '../../random';
import { playSlide } from '../../sound';
import type { Character, Look, Point } from '../../types';
import { addCharacter, isStandingStill, removeCharacter, sitOn, stopMoving, walkTo } from '../../world/characters';
import { getSeatTiles, isInsideRoom } from '../../world/room';
import { room, tileMaps } from '../../world/state';
import type { Product } from '../carrying';
import { countMistake } from '../challenge';
import { showEffect } from '../effects';
import type { Level } from '../level';
import { getWishLimit, play } from '../playState';
import type { JobDefinition } from './definition';
import { getStationTypes } from './stations';

export interface Customer {
  character: Character;
  job: JobDefinition;
  wantedProduct: Product;
  status: 'arriving' | 'waiting' | 'served' | 'leaving';
  /** How much longer they want to wait, from 1 to 0. */
  patience: number;
  /** Seconds since they said what they want. */
  orderSeconds: number;
  /** Seconds until a served customer leaves. */
  secondsLeft: number;
}

/**
 * How long customers wait at each level. When it's as busy as it gets, someone who is quick and helps them in order keeps
 * them waiting for up to 30 seconds.
 */
const PATIENCE_SECONDS: Record<Level, number> = { easy: Infinity, medium: 50, hard: 32, veryHard: 30 };

/** How long an order stays visible, in a job where the player has to remember it. */
const ORDER_SECONDS: Record<Level, number> = { easy: Infinity, medium: 12, hard: 5, veryHard: 3 };

/** How long an order stays visible in the other jobs. Their customers can't wait much shorter at very hard. */
const OTHER_ORDER_SECONDS: Record<Level, number> = { easy: Infinity, medium: Infinity, hard: Infinity, veryHard: 6 };

/** How much longer they wait with help. */
const HELP_FACTOR = 1.5;

const FIRST_ARRIVAL_SECONDS = 1;
const MINIMUM_ARRIVAL_SECONDS = 2;
const EXTRA_ARRIVAL_SECONDS = 3;

/** How far from a workstation customers go outside, in tiles. */
const OUTDOOR_REACH = 5;

/** Enough to find a place in a large room. Who doesn't find one tries again right away. */
const STANDING_SPOT_TRIES = 40;

export const customers: Customer[] = [];

let secondsUntilArrival = 0;

function createRandomLook(): Look {
  return {
    body: randomBelow(BODY_SHAPES.length),
    skin: pickRandom(LOOK_COLOURS.skin).colour,
    hair: pickRandom(LOOK_COLOURS.hair).colour,
    style: randomBelow(HAIR_STYLES.length),
    clothes: createRandomClothes(),
  };
}

function addCustomer(job: JobDefinition): void {
  const character = addCharacter({
    name: createRandomName(),
    ...room.shape.door,
    role: 'customer',
    look: createRandomLook(),
  });
  customers.push({
    character,
    job,
    wantedProduct: pickRandom(job.products),
    status: 'arriving',
    patience: 1,
    orderSeconds: 0,
    secondsLeft: 0,
  });
}

/** Outside, people stay near the work, because the player would have to go all over the place for them. */
function isNearWork(job: JobDefinition, { x, y }: Point): boolean {
  const stationTypes = getStationTypes(job);

  return (
    !room.shape.isOutdoors ||
    room.furniture.some(
      (piece) => stationTypes.includes(piece.type) && Math.hypot(piece.x - x, piece.y - y) <= OUTDOOR_REACH,
    )
  );
}

function findFreeSeat({ character, job }: Customer): boolean {
  const freeSeats = room.furniture.filter(
    (furniture) => isNearWork(job, furniture) && getSeatTiles(furniture).some((_tile, i) => !furniture.occupants[i]),
  );

  // Try them in a random order, because some may be out of reach.
  while (freeSeats.length) {
    const [furniture] = freeSeats.splice(randomBelow(freeSeats.length), 1);

    if (sitOn(character, furniture)) {
      return true;
    }
  }

  return false;
}

/** Walks to a random free tile, away from the door. */
function findStandingSpot(customer: Customer): void {
  const { width, depth, door } = room.shape;

  for (let i = 0; i < STANDING_SPOT_TRIES; i++) {
    const x = randomBelow(width);
    const y = randomBelow(depth);
    const isUnavailable =
      !isInsideRoom(x, y) ||
      tileMaps.solid[y][x] ||
      !isNearWork(customer.job, { x, y }) ||
      room.characters.some((character) => character.x === x && character.y === y);

    if (!isUnavailable && Math.hypot(x - door.x, y - door.y) > 2) {
      walkTo(customer.character, x, y, {
        onArrive: () => {
          customer.status = 'waiting';
        },
      });

      return;
    }
  }
}

function removeCustomer(customer: Customer): void {
  stopMoving(customer.character);
  removeCharacter(customer.character);
  customers.splice(customers.indexOf(customer), 1);
}

function leave(customer: Customer): void {
  customer.status = 'leaving';
  const { door } = room.shape;
  walkTo(customer.character, door.x, door.y, { onArrive: () => removeCustomer(customer) });
}

export function sendCustomersAway(): void {
  for (const customer of [...customers]) {
    leave(customer);
  }
}

/** Makes all customers disappear at once. */
export function removeAllCustomers(): void {
  for (const customer of [...customers]) {
    removeCustomer(customer);
  }
}

function getPatienceSeconds({ kitchen }: JobDefinition): number {
  return PATIENCE_SECONDS[play.level] * (kitchen?.patienceFactor ?? 1) * (play.hasHelp ? HELP_FACTOR : 1);
}

/** Whether the player has to remember what someone wants. With help, they never have to. */
export function isOrderHidden({ job, orderSeconds }: Customer): boolean {
  const visibleSeconds = (job.hidesOrders === true ? ORDER_SECONDS : OTHER_ORDER_SECONDS)[play.level];

  return !play.hasHelp && orderSeconds > visibleSeconds;
}

/** Has a customer say again what they want. */
export function askAgain(customer: Customer): void {
  customer.orderSeconds = 0;
}

/** Whether customers leave if they have to wait for too long. */
export function canLosePatience(): boolean {
  return PATIENCE_SECONDS[play.level] < Infinity;
}

/** Has someone go without what they came for. They aren't angry, only out of time. */
function giveUp(customer: Customer): void {
  showEffect(customer.character, 'outOfTime');
  playSlide(330, 165, 0.3);
  countMistake();
  leave(customer);
}

export function markServed(customer: Customer): void {
  customer.status = 'served';
  customer.secondsLeft = customer.job.staySeconds;
}

export function findCustomer(character: Character): Customer | undefined {
  return customers.find((customer) => customer.character === character);
}

/** Everyone who is waiting, in the order in which they came. */
export function listWaitingCustomers(): Customer[] {
  return customers.filter((customer) => customer.status === 'waiting');
}

function updateCustomer(customer: Customer, seconds: number): void {
  const { character, job, status } = customer;

  if (status === 'arriving' && character.seat) {
    customer.status = 'waiting';
  } else if (status === 'arriving' && isStandingStill(character)) {
    if (!job.customersSit || !findFreeSeat(customer)) {
      findStandingSpot(customer);
    }
  }

  if (status === 'waiting') {
    customer.patience -= seconds / getPatienceSeconds(job);
    customer.orderSeconds += seconds;

    if (customer.patience <= 0) {
      giveUp(customer);
    }
  }

  if (status === 'served') {
    customer.secondsLeft -= seconds;

    if (customer.secondsLeft <= 0) {
      leave(customer);
    }
  }

  // Someone may have lost their way, for example because the room was changed.
  if (status === 'leaving' && isStandingStill(character)) {
    leave(customer);
  }
}

export function prepareFirstCustomer(): void {
  secondsUntilArrival = FIRST_ARRIVAL_SECONDS;
}

/** Lets the customers of a job find a place and leave. New ones only come in while the player does this job. */
export function updateCustomers(job: JobDefinition, seconds: number, isOpen: boolean): void {
  for (const customer of customers.filter((candidate) => candidate.job === job)) {
    updateCustomer(customer, seconds);
  }

  const activeCount = customers.filter(({ status }) => status === 'arriving' || status === 'waiting').length;

  if (!isOpen || activeCount >= getWishLimit()) {
    return;
  }

  secondsUntilArrival -= seconds;

  if (secondsUntilArrival <= 0) {
    addCustomer(job);
    secondsUntilArrival = MINIMUM_ARRIVAL_SECONDS + Math.random() * EXTRA_ARRIVAL_SECONDS;
  }
}
