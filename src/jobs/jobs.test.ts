import { beforeEach, describe, expect, it } from 'vitest';
import { CATALOGUE } from '../furniture/catalogue';
import { clock, room } from '../world/state';
import { player, updateCharacter } from '../world/characters';
import { furnishLobby, removeFurniture } from '../world/room';
import { customers, getCustomerLimit, listWaitingCustomers } from './customers';
import type { JobDefinition, Product } from './definition';
import { JOBS } from './jobList';
import { clickCustomer, clickStation, getHintedProduct, getTutorialStep, playerWork } from './playerWork';
import { startJob, stopJob, updateJob } from './runJob';
import { getCoins, restoreWallet } from '../unlocks';
import { placeMissingStations } from './stations';
import { createWorkSave, getServedCount, restoreWork, work } from './workState';

const FRAME_SECONDS = 0.05;

/** Runs the game until something happens. Returns false if it doesn't happen in time. */
function runUntil(isDone: () => boolean, maximumSeconds = 60): boolean {
  for (let seconds = 0; seconds < maximumSeconds; seconds += FRAME_SECONDS) {
    if (isDone()) {
      return true;
    }

    clock.now += FRAME_SECONDS;
    updateJob(FRAME_SECONDS);

    for (const character of [...room.characters]) {
      updateCharacter(character, FRAME_SECONDS);
    }
  }

  return isDone();
}

function pickUp(product: Product): boolean {
  clickStation(room.furniture.find(({ type }) => type === product.stationType)!);

  return runUntil(() => playerWork.heldProduct === product);
}

function serveNextCustomer(): boolean {
  runUntil(() => listWaitingCustomers().length > 0);
  const [customer] = listWaitingCustomers();
  pickUp(customer.wantedProduct);
  clickCustomer(customer.character);

  return runUntil(() => customer.status !== 'waiting');
}

beforeEach(() => {
  stopJob();
  runUntil(() => customers.length === 0);
  restoreWork(undefined);
  restoreWallet();
  furnishLobby();
});

describe.each(JOBS)('$name', (job: JobDefinition) => {
  beforeEach(() => startJob(job));

  it('has a workstation in the room for every product', () => {
    for (const { stationType } of job.products) {
      expect(CATALOGUE[stationType]).toBeDefined();
      expect(room.furniture.some(({ type }) => type === stationType)).toBe(true);
    }
  });

  it('can be done from start to finish', () => {
    for (let i = 0; i < 12; i++) {
      expect(serveNextCustomer()).toBe(true);
    }

    expect(getServedCount(job)).toBe(12);
    expect(getCoins()).toBe(12);
    stopJob();
    expect(runUntil(() => customers.length === 0)).toBe(true);
    expect(room.characters.some(({ role }) => role === 'customer')).toBe(false);
  });
});

describe('the lobby', () => {
  it('is never changed by work', () => {
    const furniture = [...room.furniture];

    for (const job of JOBS) {
      startJob(job);
      placeMissingStations();
      expect(room.furniture).toEqual(furniture);
    }
  });
});

describe('customers', () => {
  beforeEach(() => startJob(JOBS[0]));

  it('wait as long as needed', () => {
    runUntil(() => listWaitingCustomers().length > 0);
    const [customer] = listWaitingCustomers();
    runUntil(() => false, 300);

    expect(customer.status).toBe('waiting');
    expect(customers).toHaveLength(1);
  });

  it('come more at once when the player has served more', () => {
    expect(getCustomerLimit()).toBe(1);
    work.servedThisShift = 4;
    expect(getCustomerLimit()).toBe(2);
    work.servedThisShift = 1000;
    expect(getCustomerLimit()).toBe(4);
    runUntil(() => false, 60);
    expect(listWaitingCustomers()).toHaveLength(4);
  });

  it('find a place to stand when there are no seats', () => {
    for (const furniture of room.furniture.filter(({ type }) => CATALOGUE[type].seats)) {
      removeFurniture(furniture);
    }

    expect(serveNextCustomer()).toBe(true);
  });

  it('only accept what they want, and show where to get it', () => {
    runUntil(() => listWaitingCustomers().length > 0);
    const [customer] = listWaitingCustomers();
    const otherProduct = JOBS[0].products.find((product) => product !== customer.wantedProduct)!;
    pickUp(otherProduct);
    clickCustomer(customer.character);
    expect(getHintedProduct()).toBe(customer.wantedProduct);
    runUntil(() => false, 5);

    expect(customer.status).toBe('waiting');
    expect(playerWork.heldProduct).toBe(otherProduct);
  });
});

describe('the player', () => {
  beforeEach(() => startJob(JOBS[0]));

  it('is shown what to do for the first customers only', () => {
    runUntil(() => listWaitingCustomers().length > 0);
    const [customer] = listWaitingCustomers();
    expect(getTutorialStep()).toEqual({ product: customer.wantedProduct });
    pickUp(customer.wantedProduct);
    expect(getTutorialStep()).toEqual({ customer });

    serveNextCustomer();
    serveNextCustomer();
    runUntil(() => listWaitingCustomers().length > 0);
    expect(getTutorialStep()).toBeNull();
  });

  it('gets nothing when walking away too soon', () => {
    clickStation(room.furniture.find(({ type }) => type === 'coffeeMachine')!);
    runUntil(() => playerWork.preparation !== null);
    player.path = [{ x: player.x, y: player.y }];
    runUntil(() => false, 5);

    expect(playerWork.heldProduct).toBeNull();
  });

  it('puts everything down when stopping, or when starting another job', () => {
    pickUp(JOBS[0].products[0]);
    startJob(JOBS[1]);
    expect(playerWork.heldProduct).toBeNull();
    expect(work.job).toBe(JOBS[1]);
  });
});

describe('what was made', () => {
  it('goes from the hand of the player to that of the customer', () => {
    startJob(JOBS[0]);
    runUntil(() => listWaitingCustomers().length > 0);
    const [{ character, wantedProduct }] = listWaitingCustomers();
    pickUp(wantedProduct);
    expect(player.heldProp).toBe(wantedProduct.prop);

    clickCustomer(character);
    runUntil(() => playerWork.heldProduct === null);
    expect(player.heldProp).toBeNull();
    expect(character.heldProp).toBe(wantedProduct.prop);
  });
});

describe('saving', () => {
  it('remembers how many customers were served', () => {
    work.servedCounts = { cafe: 7, bookshop: 2 };
    restoreWork(JSON.parse(JSON.stringify(createWorkSave())));

    expect(JOBS.map(getServedCount)).toEqual([7, 2]);
  });

  it.each([undefined, {}, { served: null }, { served: { cafe: -1, bank: 5 } }, { served: { cafe: 'many' } }])(
    'starts at zero for a save like %j',
    (saved) => {
      restoreWork(saved as never);

      expect(work.servedCounts).toEqual({});
    },
  );
});
