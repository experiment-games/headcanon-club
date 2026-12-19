import { pickRandom } from '../random';
import type { Character } from '../types';
import { isStandingStill, player, wave } from '../world/characters';
import { getFacing } from '../world/pathfinding';
import { room, shelter } from '../world/state';
import type { Activity } from './activity';
import { bring, pickUpAt, type Product } from './carrying';
import { completeTask } from './completeTask';
import { showEffect } from './effects';
import { play } from './playState';
import { createWishTimer, listWishMarkers } from './wishes';

const PRODUCTS: Product[] = [
  {
    id: 'petFood',
    icon: 'petFood',
    prop: 'petBowl',
    stationType: 'petFoodCupboard',
    stationHeight: 34,
    prepareSeconds: 1.4,
  },
  {
    id: 'brush',
    icon: 'brush',
    prop: 'brush',
    stationType: 'groomingTable',
    stationHeight: 34,
    prepareSeconds: 1,
  },
  { id: 'toy', icon: 'toy', prop: 'toyBall', stationType: 'toyBasket', stationHeight: 28, prepareSeconds: 0.8 },
];

/** How long an animal takes to find something else to do, after the player has helped it or stopped playing. */
const REST_SECONDS = 2;

/** The animals that would like something. They wait as long as needed, and are fine in the meantime. */
let wishes: { animal: Character; product: Product }[] = [];

/** What each animal got last, so that it asks for something else next time. */
const lastProducts = new Map<Character, Product>();

function findWish(animal: Character) {
  return wishes.find((wish) => wish.animal === animal);
}

function addWish(): boolean {
  const calmAnimals = room.characters.filter(
    (character) =>
      character.kind === 'animal' && isStandingStill(character) && !character.gesture && !findWish(character),
  );

  if (!calmAnimals.length) {
    return false;
  }

  const animal = pickRandom(calmAnimals);
  const product = pickRandom(PRODUCTS.filter((option) => option !== lastProducts.get(animal)));
  wishes.push({ animal, product });

  // It stays where it is, so that the player doesn't have to follow it around.
  animal.thinkDelay = Infinity;

  return true;
}

function letGo(animal: Character): void {
  animal.thinkDelay = REST_SECONDS;
}

function forgetWishes(): void {
  wishes.forEach(({ animal }) => letGo(animal));
  wishes = [];
  lastProducts.clear();
}

function help(animal: Character, product: Product): void {
  wishes = wishes.filter((wish) => wish.animal !== animal);
  lastProducts.set(animal, product);
  letGo(animal);
  animal.facing = getFacing(Math.sign(player.x - animal.x), Math.sign(player.y - animal.y));
  wave(animal);
  showEffect(animal, 'heart');
  completeTask();
}

const wishTimer = createWishTimer(addWish);

export const ANIMAL_SHELTER: Activity = {
  id: 'animalShelter',
  name: 'Animal shelter',
  icon: 'paw',
  group: 'help',
  hint: 'Bring animals what they would like.',
  countIcon: 'heart',
  countLabel: 'Happy animals',
  home: shelter,
  start: wishTimer.start,
  stop: forgetWishes,
  update(seconds) {
    if (play.activity === ANIMAL_SHELTER) {
      wishTimer.update(seconds, wishes.length);
    }
  },
  clickCharacter(character) {
    const wish = findWish(character);

    if (wish) {
      bring(
        wish.product,
        character,
        () => wishes.includes(wish),
        () => help(character, wish.product),
      );
    }

    return wish !== undefined;
  },
  clickFurniture: (furniture) => pickUpAt(furniture, PRODUCTS),
  listMarkers() {
    const animalWishes = wishes.map(({ animal, product }) => ({ target: animal, product }));

    return listWishMarkers(animalWishes, PRODUCTS);
  },
};
