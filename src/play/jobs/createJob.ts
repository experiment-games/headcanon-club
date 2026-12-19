import type { Character } from '../../types';
import { clubhouse, ownRooms, room } from '../../world/state';
import type { Activity } from '../activity';
import { bring, pickUpAt } from '../carrying';
import { completeTask } from '../completeTask';
import { showEffect } from '../effects';
import { play } from '../playState';
import { listWishMarkers } from '../wishes';
import {
  type Customer,
  findCustomer,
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
  completeTask();
}

function clickCustomer(character: Character): boolean {
  const customer = findCustomer(character);

  if (customer?.status !== 'waiting') {
    return false;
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
  const { id, name, icon, products } = job;

  return {
    id,
    name,
    icon,
    group: 'work',
    hint: 'Bring customers what they want.',
    countIcon: 'happy',
    countLabel: 'Happy customers',
    home: clubhouse,
    isForOwnRooms: true,
    hasFurnitureFor: (candidate) => hasAllStations(candidate, products),
    start: prepareFirstCustomer,
    stop: sendCustomersAway,
    clear: removeAllCustomers,
    prepareRoom() {
      if (ownRooms.includes(room)) {
        placeMissingStations(products);
      }
    },
    update: (seconds) => updateCustomers(job, seconds, play.activity?.id === id),
    clickCharacter: clickCustomer,
    clickFurniture: (furniture) => pickUpAt(furniture, products),
    listMarkers() {
      const wishes = listWaitingCustomers().map(({ character, wantedProduct }) => ({
        target: character,
        product: wantedProduct,
      }));

      return listWishMarkers(wishes, products);
    },
  };
}
