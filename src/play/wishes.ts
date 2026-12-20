import type { Character, Furniture } from '../types';
import type { Marker } from './activity';
import { carrying, listSourceMarkers, type Product } from './carrying';
import { getWishLimit, isNewTo, play } from './playState';

/** Something that someone or something needs. */
export interface Wish {
  target: Character | Furniture;
  product: Product;
  /** How much longer they want to wait, from 1 to 0. Only for who doesn't wait as long as needed. */
  patience?: number;
  /** Whether the player has to remember what it is. */
  isHidden?: boolean;
}

/** Shows all wishes, and where to get the products. While the player is learning, an arrow points out what to click. */
export function listWishMarkers(wishes: Wish[], products: Product[], height?: number): Marker[] {
  const isLearning = play.activity !== null && isNewTo(play.activity) && !carrying.preparation;
  const readyWish = wishes.find(({ product }) => product === carrying.product);
  const pointedWish = isLearning ? readyWish : undefined;
  const pointedProduct = isLearning && !readyWish && wishes.length ? wishes[0].product : null;

  const wishMarkers = wishes.map((wish): Marker => ({
    target: wish.target,
    icon: wish.isHidden ? 'speech' : wish.product.icon,
    kind: 'wish',
    height,
    patience: wish.patience,
    isReady: wish.product === carrying.product && !wish.isHidden,
    hasArrow: wish === pointedWish,
  }));

  return [...listSourceMarkers(products, pointedProduct), ...wishMarkers];
}

const FIRST_WISH_SECONDS = 0.6;
const MINIMUM_WISH_SECONDS = 1;
const EXTRA_WISH_SECONDS = 2;

/** Adds wishes one by one, up to the limit. The function that adds one returns false if nobody can want anything now. */
export function createWishTimer(addWish: () => boolean) {
  let secondsLeft = 0;

  return {
    start() {
      secondsLeft = FIRST_WISH_SECONDS;
    },
    update(seconds: number, wishCount: number) {
      if (wishCount >= getWishLimit()) {
        return;
      }

      secondsLeft -= seconds;

      if (secondsLeft <= 0 && addWish()) {
        secondsLeft = MINIMUM_WISH_SECONDS + Math.random() * EXTRA_WISH_SECONDS;
      }
    },
  };
}
