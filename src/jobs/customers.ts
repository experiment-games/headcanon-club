import { HAIR_STYLES, LOOK_COLOURS } from '../avatar/looks';
import { createRandomName } from '../chat/names';
import { pickRandom, randomBelow } from '../random';
import type { Character, Look } from '../types';
import { addCharacter, isStandingStill, removeCharacter, sitOn, stopMoving, walkTo } from '../world/characters';
import { getSeatTiles, isInsideRoom } from '../world/room';
import { room, tileMaps } from '../world/state';
import type { JobDefinition, Product } from './definition';
import { work } from './workState';

export interface Customer {
  character: Character;
  job: JobDefinition;
  wantedProduct: Product;
  /** Customers wait as long as needed. Nobody leaves without what they came for. */
  status: 'arriving' | 'waiting' | 'served' | 'leaving';
  /** Seconds until a served customer leaves. */
  secondsLeft: number;
}

/** It starts with one customer at a time, and gets busier as the player serves more of them. */
const MAXIMUM_CUSTOMERS = 4;
const SERVED_PER_EXTRA_CUSTOMER = 4;

const FIRST_ARRIVAL_SECONDS = 1;
const MINIMUM_ARRIVAL_SECONDS = 2;
const EXTRA_ARRIVAL_SECONDS = 3;

export const customers: Customer[] = [];

let secondsUntilArrival = 0;

/** How many customers can want something at the same time. */
export function getCustomerLimit(): number {
  return Math.min(MAXIMUM_CUSTOMERS, 1 + Math.floor(work.servedThisShift / SERVED_PER_EXTRA_CUSTOMER));
}

function createRandomLook(): Look {
  return {
    skin: pickRandom(LOOK_COLOURS.skin),
    hair: pickRandom(LOOK_COLOURS.hair),
    style: randomBelow(HAIR_STYLES.length),
    shirt: pickRandom(LOOK_COLOURS.shirt),
    pants: pickRandom(LOOK_COLOURS.pants),
  };
}

function addCustomer(job: JobDefinition): void {
  const character = addCharacter({
    name: createRandomName(),
    ...room.shape.door,
    role: 'customer',
    look: createRandomLook(),
  });
  customers.push({ character, job, wantedProduct: pickRandom(job.products), status: 'arriving', secondsLeft: 0 });
}

function findFreeSeat({ character }: Customer): boolean {
  const freeSeats = room.furniture.filter((furniture) =>
    getSeatTiles(furniture).some((_tile, i) => !furniture.occupants[i]),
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

  for (let i = 0; i < 40; i++) {
    const x = randomBelow(width);
    const y = randomBelow(depth);
    const isUnavailable =
      !isInsideRoom(x, y) ||
      tileMaps.solid[y][x] ||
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

/** Lets customers come in, find a place and leave. */
export function updateCustomers(seconds: number): void {
  for (const customer of [...customers]) {
    updateCustomer(customer, seconds);
  }

  const activeCount = customers.filter(({ status }) => status === 'arriving' || status === 'waiting').length;

  if (!work.job || activeCount >= getCustomerLimit()) {
    return;
  }

  secondsUntilArrival -= seconds;

  if (secondsUntilArrival <= 0) {
    addCustomer(work.job);
    secondsUntilArrival = MINIMUM_ARRIVAL_SECONDS + Math.random() * EXTRA_ARRIVAL_SECONDS;
  }
}
