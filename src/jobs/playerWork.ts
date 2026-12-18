import { saveGame } from '../save';
import { playBlip, playErrorBlip } from '../sound';
import type { Character, Furniture, Point } from '../types';
import { earnCoin } from '../unlocks';
import { isStandingStill, player, walkTo } from '../world/characters';
import { getFacing } from '../world/pathfinding';
import { clock } from '../world/state';
import { type Customer, findCustomer, listWaitingCustomers, markServed } from './customers';
import type { Product } from './definition';
import { showEffect } from './effects';
import { getStationProduct } from './stations';
import { getServedCount, recordServedCustomer, work } from './workState';

interface Preparation {
  station: Furniture;
  product: Product;
  secondsLeft: number;
}

/** What the player is carrying and making. */
export const playerWork = {
  heldProduct: null as Product | null,
  preparation: null as Preparation | null,
};

/** How close the player has to be to use a workstation or hand something over. */
const REACH = 2;

const HINT_SECONDS = 2;

/** The first customers of a job come with an arrow that points out what to click. */
const TUTORIAL_CUSTOMERS = 2;

/** The product whose workstation is pointed out, because the player needs it first. */
let hint: { product: Product; until: number } | null = null;

export function getHintedProduct(): Product | null {
  return hint && hint.until > clock.now ? hint.product : null;
}

function setHeldProduct(product: Product | null): void {
  playerWork.heldProduct = product;
  player.heldProp = product?.prop ?? null;
}

export function putEverythingDown(): void {
  setHeldProduct(null);
  playerWork.preparation = null;
  hint = null;
}

/** Has the player walk next to something, turn to it, and then do something. */
function walkUpTo(target: Point, onArrive: () => void): void {
  walkTo(player, target.x, target.y, {
    onArrive: () => {
      const deltaX = target.x - player.x;
      const deltaY = target.y - player.y;

      if (Math.hypot(deltaX, deltaY) < REACH) {
        player.facing = getFacing(Math.sign(deltaX), Math.sign(deltaY));
        onArrive();
      }
    },
  });
}

/** Handles a click on furniture. Returns false if it isn't a workstation of the current job. */
export function clickStation(station: Furniture): boolean {
  const product = getStationProduct(station);

  if (!product) {
    return false;
  }

  if (playerWork.preparation?.station !== station) {
    walkUpTo(station, () => {
      playerWork.preparation = { station, product, secondsLeft: product.prepareSeconds };
    });
  }

  return true;
}

function serve(customer: Customer): void {
  if (customer.status !== 'waiting' || playerWork.heldProduct !== customer.wantedProduct) {
    return;
  }

  setHeldProduct(null);
  customer.character.heldProp = customer.wantedProduct.prop;
  markServed(customer);
  recordServedCustomer(customer.job);
  earnCoin();
  showEffect(customer.character, 'happy');
  showEffect(player, 'coin');
  playBlip(880, 0.12);
  saveGame();
}

/** Whether the player is carrying what this character is waiting for. */
export function isCarryingFor(character: Character): boolean {
  const customer = findCustomer(character);

  return customer?.status === 'waiting' && customer.wantedProduct === playerWork.heldProduct;
}

/** Handles a click on a character. Returns false if they aren't waiting for anything. */
export function clickCustomer(character: Character): boolean {
  const customer = findCustomer(character);

  if (customer?.status !== 'waiting') {
    return false;
  }

  if (playerWork.heldProduct === customer.wantedProduct) {
    walkUpTo(character, () => serve(customer));
  } else {
    hint = { product: customer.wantedProduct, until: clock.now + HINT_SECONDS };
    playErrorBlip();
  }

  return true;
}

/** Continues what the player is making. Walking away cancels it. */
export function updatePlayerWork(seconds: number): void {
  const { preparation } = playerWork;

  if (!preparation) {
    return;
  }

  if (!isStandingStill(player)) {
    playerWork.preparation = null;

    return;
  }

  preparation.secondsLeft -= seconds;

  if (preparation.secondsLeft <= 0) {
    playerWork.preparation = null;
    setHeldProduct(preparation.product);
    playBlip(660, 0.07);
  }
}

export type TutorialStep = { customer: Customer } | { product: Product } | null;

/** What to point at while the player is learning a job. */
export function getTutorialStep(): TutorialStep {
  const [firstCustomer] = listWaitingCustomers();
  const { heldProduct, preparation } = playerWork;

  if (!work.job || !firstCustomer || preparation || getServedCount(work.job) >= TUTORIAL_CUSTOMERS) {
    return null;
  }

  const customer = listWaitingCustomers().find(({ wantedProduct }) => wantedProduct === heldProduct);

  return customer ? { customer } : { product: firstCustomer.wantedProduct };
}
