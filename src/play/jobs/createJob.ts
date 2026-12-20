import { texts } from '../../languages/texts';
import type { Character } from '../../types';
import { ownRooms, room } from '../../world/state';
import type { Activity } from '../activity';
import { playBlip } from '../../sound';
import { bring, carrying, pickUpAt } from '../carrying';
import { completeTask } from '../completeTask';
import { showEffect } from '../effects';
import { play } from '../playState';
import { listWishMarkers } from '../wishes';
import {
  askAgain,
  canLosePatience,
  type Customer,
  findCustomer,
  isOrderHidden,
  listWaitingCustomers,
  markServed,
  prepareFirstCustomer,
  removeAllCustomers,
  sendCustomersAway,
  updateCustomers,
} from './customers';
import type { JobDefinition } from './definition';
import { hasAllStations, placeMissingStations } from './stations';

function serve(customer: Customer): void {
  customer.character.heldProp = customer.wantedProduct.prop;
  markServed(customer);
  showEffect(customer.character, 'happy');
  customer.job.onServed?.(customer.character);
  completeTask();
}

function clickCustomer(character: Character): boolean {
  const customer = findCustomer(character);

  if (customer?.status !== 'waiting') {
    return false;
  }

  if (isOrderHidden(customer) && carrying.product !== customer.wantedProduct) {
    askAgain(customer);
    playBlip(520, 0.08);

    return true;
  }

  bring(
    customer.wantedProduct,
    character,
    () => customer.status === 'waiting',
    () => serve(customer),
  );

  return true;
}

/** Turns a job into an activity, in which the player brings customers what they want. */
export function createJob(job: JobDefinition): Activity {
  const { id, name, icon, home, products, kitchen } = job;

  return {
    id,
    name,
    icon,
    group: 'work',
    countIcon: 'happy',
    countLabel: texts.menus.happyCustomers,
    home,
    isForOwnRooms: true,
    hasFurnitureFor: (candidate) => hasAllStations(candidate, job),
    start() {
      prepareFirstCustomer();
      kitchen?.reset();
    },
    stop() {
      sendCustomersAway();
      kitchen?.reset();
    },
    clear: removeAllCustomers,
    prepareRoom() {
      if (ownRooms.includes(room)) {
        placeMissingStations(job);
      }
    },
    update(seconds) {
      const isOpen = play.activity?.id === id;
      updateCustomers(job, seconds, isOpen);

      if (isOpen) {
        kitchen?.update();
      }
    },
    clickCharacter: clickCustomer,
    clickFurniture: (furniture) => kitchen?.clickFurniture(furniture) ?? pickUpAt(furniture, products),
    listMarkers() {
      const wishes = listWaitingCustomers().map((customer) => ({
        target: customer.character,
        product: customer.wantedProduct,
        patience: canLosePatience() ? customer.patience : undefined,
        isHidden: isOrderHidden(customer),
      }));

      return kitchen
        ? [...kitchen.listMarkers(wishes.map(({ product }) => product)), ...listWishMarkers(wishes, [])]
        : listWishMarkers(wishes, products);
    },
    listFlyingProps: () => kitchen?.listFlyingProps() ?? [],
  };
}
