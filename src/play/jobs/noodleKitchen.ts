import type { PropName } from '../../avatar/props';
import type { IconName } from '../../drawing/icons';
import {
  type BowlContents,
  type BowlId,
  BOWLS,
  EMPTY_BOWL,
  type FullBowl,
  getBowlState,
} from '../../furniture/bowlContents';
import { playBlip, playErrorBlip } from '../../sound';
import type { Furniture } from '../../types';
import { room } from '../../world/state';
import type { Marker } from '../activity';
import { carrying, getHintedProduct, hold, type Product, walkUpTo } from '../carrying';
import { showEffect } from '../effects';
import { isNewTo, play } from '../playState';
import type { Kitchen } from './definition';
import { createThrower } from './throwing';

// The player makes a bowl out of a soup, noodles and a topping, in any order. Something else of the same kind takes the
// place of what is in the bowl, so nothing can go wrong for good.

const BOWL_TYPE = 'noodleBowl';

type Part = { icon: IconName; prop: PropName; stationType: string } & {
  [Kind in keyof FullBowl]: { kind: Kind; id: FullBowl[Kind] };
}[keyof FullBowl];

const PARTS: Part[] = [
  { kind: 'soup', id: 'red', icon: 'redSoup', prop: 'redSoup', stationType: 'redSoupPot' },
  { kind: 'soup', id: 'green', icon: 'greenSoup', prop: 'greenSoup', stationType: 'greenSoupPot' },
  { kind: 'noodles', id: 'thin', icon: 'thinNoodles', prop: 'thinNoodles', stationType: 'thinNoodleBox' },
  { kind: 'noodles', id: 'thick', icon: 'thickNoodles', prop: 'thickNoodles', stationType: 'thickNoodleBox' },
  { kind: 'topping', id: 'egg', icon: 'slicedEgg', prop: 'slicedEgg', stationType: 'eggTray' },
  { kind: 'topping', id: 'fishCake', icon: 'fishCake', prop: 'fishCake', stationType: 'fishCakeTray' },
  { kind: 'topping', id: 'mushroom', icon: 'mushroom', prop: 'mushroom', stationType: 'mushroomTray' },
];

export interface BowlProduct extends Product {
  id: BowlId;
  contents: FullBowl;
}

export const BOWL_PRODUCTS: BowlProduct[] = BOWLS.map(({ id, ...contents }) => ({
  id,
  contents,
  icon: id,
  prop: id,
  stationType: BOWL_TYPE,
  stationHeight: 44,
  prepareSeconds: 0,
}));

const PART_HEIGHT = 50;
const BOWL_HEIGHT = 44;

const thrower = createThrower<Part>();

let contents: BowlContents = EMPTY_BOWL;

function findBowl(): Furniture | undefined {
  return room.furniture.find(({ type }) => type === BOWL_TYPE);
}

/** The bowl that is ready to serve. */
export function getFilledBowl(): BowlProduct | null {
  const bowlState = getBowlState(contents);

  return thrower.isBusy()
    ? null
    : (BOWL_PRODUCTS.find((product) => getBowlState(product.contents) === bowlState) ?? null);
}

function setContents(newContents: BowlContents): void {
  contents = newContents;
  const bowl = findBowl();

  if (bowl) {
    bowl.state = getBowlState(contents);
  }
}

function clickBowl(bowl: Furniture): void {
  const product = getFilledBowl();

  if (!product) {
    playErrorBlip();

    return;
  }

  walkUpTo(bowl, () => {
    if (getFilledBowl() === product) {
      setContents(EMPTY_BOWL);
      hold(product);
      playBlip(880, 0.1);
    }
  });
}

/** The parts that still have to go into the bowl for a product, or have to take the place of something else. */
function listMissingParts(product: BowlProduct): Part[] {
  return PARTS.filter(({ kind, id }) => product.contents[kind] === id && contents[kind] !== id);
}

function findProduct(product: Product | null): BowlProduct | undefined {
  return BOWL_PRODUCTS.find((bowl) => bowl === product);
}

/** The bowl that the player learns to make, until they have done it a few times. */
function findLesson(wanted: Product[]): BowlProduct | undefined {
  const isLearning = play.activity !== null && isNewTo(play.activity) && !thrower.isBusy();
  const hasWantedBowl = carrying.product !== null && wanted.includes(carrying.product);

  return isLearning && !hasWantedBowl ? findProduct(wanted[0] ?? null) : undefined;
}

function listMarkers(wanted: Product[]): Marker[] {
  const lesson = findLesson(wanted);
  const pointedStation = lesson && (listMissingParts(lesson)[0]?.stationType ?? BOWL_TYPE);
  const hinted = findProduct(getHintedProduct());
  const hintedStations = hinted ? listMissingParts(hinted).map(({ stationType }) => stationType) : [];
  const filled = getFilledBowl();
  const bowl = findBowl();

  const markers = PARTS.flatMap(({ icon, stationType }) =>
    room.furniture
      .filter(({ type }) => type === stationType)
      .map((station): Marker => ({
        target: station,
        icon,
        kind: 'source',
        height: PART_HEIGHT,
        isHinted: hintedStations.includes(stationType),
        hasArrow: stationType === pointedStation,
      })),
  );

  return bowl && filled
    ? [
        ...markers,
        {
          target: bowl,
          icon: filled.icon,
          kind: 'source',
          height: BOWL_HEIGHT,
          isHinted: filled === hinted,
          hasArrow: pointedStation === BOWL_TYPE,
        },
      ]
    : markers;
}

export const NOODLE_KITCHEN: Kitchen = {
  stationTypes: [...PARTS.map(({ stationType }) => stationType), BOWL_TYPE],
  patienceFactor: 1.9,

  reset() {
    thrower.clear();
    setContents(EMPTY_BOWL);
  },

  update() {
    const part = thrower.takeLanded();

    if (part) {
      setContents({ ...contents, [part.kind]: part.id });
      const bowl = findBowl();
      playBlip(getFilledBowl() ? 660 : 300, 0.1);

      if (bowl && getFilledBowl()) {
        showEffect(bowl, 'star');
      }
    }
  },

  clickFurniture(furniture) {
    if (furniture.type === BOWL_TYPE) {
      clickBowl(furniture);

      return true;
    }

    const part = PARTS.find(({ stationType }) => stationType === furniture.type);

    if (part) {
      walkUpTo(furniture, () => {
        if (!thrower.isBusy() && findBowl()) {
          thrower.throwFrom(furniture, part);
        }
      });
    }

    return part !== undefined;
  },

  listMarkers,
  listFlyingProps: () => thrower.listFlyingProps(findBowl()),
};
