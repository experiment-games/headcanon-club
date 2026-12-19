import { CATALOGUE } from '../furniture/catalogue';
import type { GrowthNeed } from '../furniture/definition';
import { pickRandom, randomBelow } from '../random';
import type { Furniture } from '../types';
import { greenhouse, room } from '../world/state';
import type { Activity } from './activity';
import { bring, pickUpAt, type Product } from './carrying';
import { completeTask } from './completeTask';
import { showEffect } from './effects';
import { getWishLimit, play } from './playState';
import { listWishMarkers } from './wishes';

const PRODUCTS: Record<GrowthNeed, Product> = {
  seeds: {
    id: 'seeds',
    icon: 'seeds',
    prop: 'seedBag',
    stationType: 'seedStand',
    stationHeight: 47,
    prepareSeconds: 0.8,
  },
  water: {
    id: 'water',
    icon: 'water',
    prop: 'wateringCan',
    stationType: 'waterBarrel',
    stationHeight: 32,
    prepareSeconds: 1.6,
  },
  compost: {
    id: 'compost',
    icon: 'compost',
    prop: 'compostBucket',
    stationType: 'compostBin',
    stationHeight: 34,
    prepareSeconds: 1.2,
  },
};

const PRODUCT_LIST = Object.values(PRODUCTS);

/** How high above the floor wishes float, in pixels. Nothing that still needs something grows higher. */
const WISH_HEIGHT = 30;

const FIRST_WISH_SECONDS = 0.6;
const MINIMUM_WISH_SECONDS = 1;
const EXTRA_WISH_SECONDS = 2;

/** How long flowers stay, before they go to a new home and there is space for seeds again. */
const BLOOM_SECONDS = 14;

/** The plants that need something now. They wait as long as needed, and never wilt. */
const thirstyPlants: Furniture[] = [];
const bloomSecondsLeft = new Map<Furniture, number>();
let secondsUntilWish = 0;

function getNeeds({ type }: Furniture): GrowthNeed[] {
  return CATALOGUE[type].growthNeeds ?? [];
}

/** What a plant needs to grow, or undefined if it is in bloom or not a plant at all. */
function getNeededProduct(plant: Furniture): Product | undefined {
  const need = getNeeds(plant).at(plant.state);

  return need && PRODUCTS[need];
}

function listPlants(): Furniture[] {
  return room.furniture.filter((furniture) => getNeeds(furniture).length > 0);
}

function forgetPlants(): void {
  thirstyPlants.length = 0;
  bloomSecondsLeft.clear();
}

function start(): void {
  forgetPlants();
  secondsUntilWish = FIRST_WISH_SECONDS;

  listPlants().forEach((plant, i) => {
    plant.state = i % getNeeds(plant).length;
  });
}

function grow(plant: Furniture): void {
  const { length: firstBloom } = getNeeds(plant);
  const { stateCount = 1 } = CATALOGUE[plant.type];
  thirstyPlants.splice(thirstyPlants.indexOf(plant), 1);
  plant.state++;

  if (plant.state === firstBloom) {
    plant.state += randomBelow(stateCount - firstBloom);
    bloomSecondsLeft.set(plant, BLOOM_SECONDS);
  }

  showEffect(plant, 'happy');
  completeTask();
}

function clickFurniture(furniture: Furniture): boolean {
  const product = getNeededProduct(furniture);

  if (product && thirstyPlants.includes(furniture)) {
    bring(
      product,
      furniture,
      () => thirstyPlants.includes(furniture),
      () => grow(furniture),
    );

    return true;
  }

  // Plants don't react to clicks in any other way now, because that would change how far they have grown.
  return getNeeds(furniture).length > 0 || pickUpAt(furniture, PRODUCT_LIST);
}

function updateBlooms(seconds: number): void {
  for (const [plant, secondsLeft] of bloomSecondsLeft) {
    bloomSecondsLeft.set(plant, secondsLeft - seconds);

    if (secondsLeft <= seconds) {
      bloomSecondsLeft.delete(plant);
      plant.state = 0;
    }
  }
}

function addWish(): void {
  const contentPlants = listPlants().filter((plant) => getNeededProduct(plant) && !thirstyPlants.includes(plant));

  if (contentPlants.length) {
    thirstyPlants.push(pickRandom(contentPlants));
    secondsUntilWish = MINIMUM_WISH_SECONDS + Math.random() * EXTRA_WISH_SECONDS;
  }
}

export const GARDEN: Activity = {
  id: 'garden',
  name: 'Garden',
  icon: 'flower',
  group: 'help',
  hint: 'Bring plants what they need.',
  countIcon: 'flower',
  countLabel: 'Times you helped a plant',
  home: greenhouse,
  start,
  stop: forgetPlants,
  update(seconds) {
    if (play.activity !== GARDEN) {
      return;
    }

    updateBlooms(seconds);

    if (thirstyPlants.length < getWishLimit()) {
      secondsUntilWish -= seconds;

      if (secondsUntilWish <= 0) {
        addWish();
      }
    }
  },
  clickFurniture,
  listMarkers() {
    const wishes = thirstyPlants.map((plant) => ({ target: plant, product: getNeededProduct(plant)! }));

    return listWishMarkers(wishes, PRODUCT_LIST, WISH_HEIGHT);
  },
};
