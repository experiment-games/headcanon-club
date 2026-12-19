import type { PropName } from '../avatar/props';
import type { IconName } from '../drawing/icons';
import { CATALOGUE } from '../furniture/catalogue';
import { getCoveredTiles } from '../furniture/geometry';
import { getMiddle } from '../furniture/middle';
import { playBlip, playErrorBlip } from '../sound';
import type { Furniture, Point } from '../types';
import { isStandingStill, player, walkTo } from '../world/characters';
import { getFacing } from '../world/pathfinding';
import { clock, room } from '../world/state';
import type { Marker } from './activity';

/** Something to carry from one place to another. It is picked up at a station, which is a piece of furniture. */
export interface Product {
  id: string;
  icon: IconName;
  /** What it looks like in someone's hand. */
  prop: PropName;
  /** Key in the furniture catalogue. */
  stationType: string;
  /** How high above the floor the icon of the station floats, in pixels. Keep it above other icons that are close to it. */
  stationHeight: number;
  /** How long it takes to make one, or to get it. */
  prepareSeconds: number;
  /** The state of the station while that goes on, for one that does something. It is 0 for the rest of the time. */
  workingState?: number;
}

interface Preparation {
  station: Furniture;
  product: Product;
  secondsLeft: number;
}

/** What the player is carrying and preparing. */
export const carrying = {
  product: null as Product | null,
  preparation: null as Preparation | null,
};

/** How close the player has to be to use a station or hand something over. */
const REACH = 2;

const HINT_SECONDS = 2;

/** The product whose station is pointed out, because the player needs it first. */
let hint: { product: Product; until: number } | null = null;

export function getHintedProduct(): Product | null {
  return hint && hint.until > clock.now ? hint.product : null;
}

export function showWhereToGet(product: Product): void {
  hint = { product, until: clock.now + HINT_SECONDS };
  playErrorBlip();
}

export function hold(product: Product | null): void {
  carrying.product = product;
  player.heldProp = product?.prop ?? null;
}

function startPreparing(station: Furniture, product: Product): void {
  stopPreparing();
  carrying.preparation = { station, product, secondsLeft: product.prepareSeconds };
  station.state = product.workingState ?? station.state;
}

function stopPreparing(): void {
  const { preparation } = carrying;

  if (preparation?.product.workingState !== undefined) {
    preparation.station.state = 0;
  }

  carrying.preparation = null;
}

export function putEverythingDown(): void {
  hold(null);
  stopPreparing();
  hint = null;
}

/** Turns the player to something nearby. */
export function facePoint({ x, y }: Point): void {
  player.facing = getFacing(Math.sign(x - player.x), Math.sign(y - player.y));
}

/** Has the player walk next to someone or something, turn to it, and then do something. */
export function walkUpTo(target: Point, onArrive: () => void): void {
  walkTo(player, target.x, target.y, {
    onArrive: () => {
      if (Math.hypot(target.x - player.x, target.y - player.y) < REACH) {
        facePoint(target);
        onArrive();
      }
    },
  });

  // Nothing stops the player from walking on to the tile of someone who stands there.
  const lastTile = player.path.at(-1);

  if (lastTile?.x === target.x && lastTile.y === target.y) {
    player.path.pop();
  }
}

/** Has the player walk to where a station can be used. */
export function walkToStation(station: Furniture, onArrive: () => void): void {
  const definition = CATALOGUE[station.type];

  if (!definition.useTile) {
    walkUpTo(station, onArrive);

    return;
  }

  const [tile] = getCoveredTiles(definition, station.x, station.y, station.rotation, [definition.useTile]);

  walkTo(player, tile.x, tile.y, {
    onArrive: () => {
      if (player.x === tile.x && player.y === tile.y) {
        facePoint(getMiddle(station));
        onArrive();
      }
    },
  });
}

/** Handles a click on furniture. Returns false if it isn't a station of one of these products. */
export function pickUpAt(station: Furniture, products: Product[]): boolean {
  const product = products.find(({ stationType }) => stationType === station.type);

  if (!product) {
    return false;
  }

  if (carrying.preparation?.station !== station) {
    walkToStation(station, () => startPreparing(station, product));
  }

  return true;
}

/** Brings a product to whatever needs it. If the player doesn't have it yet, shows where to get it. */
export function bring(product: Product, target: Point, isStillNeeded: () => boolean, onGive: () => void): void {
  if (carrying.product !== product) {
    showWhereToGet(product);

    return;
  }

  walkUpTo(target, () => {
    if (carrying.product === product && isStillNeeded()) {
      hold(null);
      onGive();
    }
  });
}

/** Continues what the player is preparing. Walking away cancels it. */
export function updateCarrying(seconds: number): void {
  const { preparation } = carrying;

  if (!preparation) {
    return;
  }

  if (!isStandingStill(player)) {
    stopPreparing();

    return;
  }

  preparation.secondsLeft -= seconds;

  if (preparation.secondsLeft <= 0) {
    stopPreparing();
    hold(preparation.product);
    playBlip(660, 0.07);
  }
}

/** Shows what can be picked up where. An arrow points at the stations of one of the products, if it is given. */
export function listSourceMarkers(products: Product[], pointedProduct: Product | null): Marker[] {
  const { preparation } = carrying;

  return room.furniture.flatMap((station): Marker[] => {
    const product = products.find(({ stationType }) => stationType === station.type);

    if (!product) {
      return [];
    }

    const isPreparing = preparation?.station === station;

    return [
      {
        target: station,
        icon: product.icon,
        kind: 'source',
        height: product.stationHeight,
        isHinted: product === getHintedProduct(),
        progress: isPreparing ? 1 - preparation.secondsLeft / product.prepareSeconds : undefined,
        hasArrow: product === pointedProduct,
      },
    ];
  });
}
