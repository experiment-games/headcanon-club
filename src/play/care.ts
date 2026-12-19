import type { IconName } from '../drawing/icons';
import { pickRandom } from '../random';
import type { Character, Room } from '../types';
import { isStandingStill, player, wave } from '../world/characters';
import { getFacing } from '../world/pathfinding';
import { room } from '../world/state';
import type { Activity } from './activity';
import { bring, pickUpAt, type Product } from './carrying';
import { completeTask } from './completeTask';
import { showEffect } from './effects';
import { play } from './playState';
import { createWishTimer, listWishMarkers } from './wishes';

// Looking after animals: they ask for something one by one, and the player brings it.

/** Something that an animal can ask for. */
export interface Treat extends Product {
  /** What an animal shows when it gets this. */
  thanks: IconName;
}

/** Everything that makes one place with animals different from another. */
export interface CareDefinition {
  id: string;
  name: string;
  icon: IconName;
  countLabel: string;
  home: Room;
  treats: Treat[];
}

interface Wish {
  animal: Character;
  product: Treat;
}

/** How long an animal takes to find something else to do, after the player has helped it or stopped playing. */
const REST_SECONDS = 2;

function letGo(animal: Character): void {
  animal.thinkDelay = REST_SECONDS;
}

export function createCare({ treats, home, ...details }: CareDefinition): Activity {
  /** The animals that would like something. They wait as long as needed, and are fine in the meantime. */
  let wishes: Wish[] = [];

  /** What each animal got last, so that it asks for something else next time. */
  const lastTreats = new Map<Character, Treat>();

  function findWish(animal: Character): Wish | undefined {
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
    const product = pickRandom(treats.filter((option) => option !== lastTreats.get(animal)));
    wishes.push({ animal, product });

    // It stays where it is, so that the player doesn't have to follow it around.
    animal.thinkDelay = Infinity;

    return true;
  }

  function help({ animal, product }: Wish): void {
    wishes = wishes.filter((wish) => wish.animal !== animal);
    lastTreats.set(animal, product);
    letGo(animal);
    animal.facing = getFacing(Math.sign(player.x - animal.x), Math.sign(player.y - animal.y));
    wave(animal);
    showEffect(animal, product.thanks);
    completeTask();
  }

  const wishTimer = createWishTimer(addWish);

  const activity: Activity = {
    ...details,
    group: 'help',
    countIcon: 'heart',
    home,
    start: wishTimer.start,
    stop() {
      wishes.forEach(({ animal }) => letGo(animal));
      wishes = [];
      lastTreats.clear();
    },
    update(seconds) {
      if (play.activity === activity) {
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
          () => help(wish),
        );
      }

      return wish !== undefined;
    },
    clickFurniture: (furniture) => pickUpAt(furniture, treats),
    listMarkers: () =>
      listWishMarkers(
        wishes.map(({ animal, product }) => ({ target: animal, product })),
        treats,
      ),
  };

  return activity;
}
