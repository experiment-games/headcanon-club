import type { PropName } from '../../avatar/props';
import type { IconName } from '../../drawing/icons';
import { findMix, type FruitId, getBlenderState, MIX_IDS, type MixId, MIXES } from '../../furniture/blenderContents';
import { getMiddle } from '../../furniture/middle';
import { playBlip, playErrorBlip, playSlide } from '../../sound';
import type { Furniture } from '../../types';
import { player, raiseArms } from '../../world/characters';
import { clock, room } from '../../world/state';
import type { FlyingProp, Marker } from '../activity';
import { carrying, getHintedProduct, hold, type Product, walkUpTo } from '../carrying';
import { showEffect } from '../effects';
import { isNewTo, play } from '../playState';
import type { Kitchen } from './definition';

// The player throws two fruits into the blender, which mixes their colours: yellow and blue become green. A wrong mix is
// no mistake. It is for the next customer who wants that colour, or makes way for the next fruit.

const BLENDER_TYPE = 'blender';

interface Fruit {
  id: FruitId;
  icon: IconName;
  prop: PropName;
  stationType: string;
}

const FRUITS: Fruit[] = [
  { id: 'strawberry', icon: 'strawberry', prop: 'strawberry', stationType: 'strawberryCrate' },
  { id: 'pineapple', icon: 'pineapple', prop: 'pineapple', stationType: 'pineappleCrate' },
  { id: 'blueberry', icon: 'blueberry', prop: 'blueberry', stationType: 'blueberryCrate' },
];

export interface Juice extends Product {
  id: MixId;
}

export const JUICES: Juice[] = MIX_IDS.map((id) => ({
  id,
  icon: id,
  prop: id,
  stationType: BLENDER_TYPE,
  stationHeight: 60,
  prepareSeconds: 0,
}));

const CRATE_HEIGHT = 50;
const BLENDER_HEIGHT = 56;

const MIXING_SECONDS = 1.1;
const THROW_SECONDS = 0.45;
const THROW_HEIGHT = 24;

/** Where a fruit leaves the crate, and where it falls into the blender, in pixels above the floor. */
const THROW_FROM = 26;
const THROW_TO = 34;

let fruits: FruitId[] = [];
let thrown: { fruit: Fruit; station: Furniture; startedAt: number } | null = null;

/** When the blender started to mix. Null if it doesn't. */
let mixingSince: number | null = null;

function findBlender(): Furniture | undefined {
  return room.furniture.find(({ type }) => type === BLENDER_TYPE);
}

function isBusy(): boolean {
  return thrown !== null || mixingSince !== null;
}

/** The juice in the blender, if it is ready to pour. */
export function getMixedJuice(): Juice | null {
  return fruits.length === 2 && !isBusy() ? JUICES.find(({ id }) => id === findMix(fruits))! : null;
}

function showInBlender(): void {
  const blender = findBlender();

  if (blender) {
    blender.state = getBlenderState(fruits, mixingSince !== null);
  }
}

function setFruits(newFruits: FruitId[]): void {
  fruits = newFruits;
  showInBlender();
}

function throwFruit(fruit: Fruit, station: Furniture): void {
  if (isBusy() || !findBlender()) {
    return;
  }

  // Whatever nobody wanted makes way.
  if (fruits.length === 2) {
    setFruits([]);
  }

  thrown = { fruit, station, startedAt: clock.now };
  raiseArms(player, THROW_SECONDS);
  playSlide(420, 760, 0.18);
}

function pour(juice: Juice): void {
  if (getMixedJuice() === juice) {
    setFruits([]);
    hold(juice);
    playBlip(880, 0.1);
  }
}

function clickBlender(blender: Furniture): void {
  const juice = getMixedJuice();

  if (juice) {
    walkUpTo(blender, () => pour(juice));
  } else if (fruits.length === 1 && !isBusy()) {
    walkUpTo(blender, () => {
      if (fruits.length === 1 && !isBusy()) {
        setFruits([]);
        showEffect(blender, 'puff');
      }
    });
  } else if (!isBusy()) {
    playErrorBlip();
  }
}

/** The fruits that still have to go in for a juice. Null if there is something in the blender that doesn't belong in it. */
function listMissingFruits({ id }: Juice): FruitId[] | null {
  const missing: FruitId[] = [...MIXES[id].fruits];

  // A juice that is ready makes way for the next fruit.
  for (const fruit of fruits.length < 2 ? fruits : []) {
    const index = missing.indexOf(fruit);

    if (index < 0) {
      return null;
    }

    missing.splice(index, 1);
  }

  return missing;
}

/** The workstations that are needed for a juice now, with the one to go to first. */
function listNextStations(juice: Juice): string[] {
  if (getMixedJuice() === juice) {
    return [BLENDER_TYPE];
  }

  const missing = listMissingFruits(juice);

  return missing ? missing.map((id) => FRUITS.find((fruit) => fruit.id === id)!.stationType) : [BLENDER_TYPE];
}

function findJuice(product: Product | null): Juice | undefined {
  return JUICES.find((juice) => juice === product);
}

/** The juice that the player learns to make, until they have done it a few times. */
function findLesson(wanted: Product[]): Juice | undefined {
  const isLearning = play.activity !== null && isNewTo(play.activity) && !isBusy();
  const hasWantedJuice = carrying.product !== null && wanted.includes(carrying.product);

  return isLearning && !hasWantedJuice ? findJuice(wanted[0] ?? null) : undefined;
}

function listMarkers(wanted: Product[]): Marker[] {
  const lesson = findLesson(wanted);
  const pointedStation = lesson && listNextStations(lesson)[0];
  const hinted = findJuice(getHintedProduct());
  const hintedStations = hinted ? listNextStations(hinted) : [];

  const createMarker = (station: Furniture, icon: IconName, height: number, progress?: number): Marker => ({
    target: station,
    icon,
    kind: 'source',
    height,
    progress,
    isHinted: hintedStations.includes(station.type),
    hasArrow: station.type === pointedStation,
  });

  const crates = FRUITS.flatMap(({ icon, stationType }) =>
    room.furniture.filter(({ type }) => type === stationType).map((crate) => createMarker(crate, icon, CRATE_HEIGHT)),
  );
  const blender = findBlender();

  if (!blender || !fruits.length) {
    return crates;
  }

  const content = fruits.length === 2 ? findMix(fruits) : fruits[0];
  const progress = mixingSince === null ? undefined : Math.min(1, (clock.now - mixingSince) / MIXING_SECONDS);

  return [...crates, createMarker(blender, content, BLENDER_HEIGHT, progress)];
}

export const JUICE_KITCHEN: Kitchen = {
  stationTypes: [...FRUITS.map(({ stationType }) => stationType), BLENDER_TYPE],
  patienceFactor: 1.5,

  reset() {
    thrown = null;
    mixingSince = null;
    setFruits([]);
  },

  update() {
    if (thrown && clock.now - thrown.startedAt >= THROW_SECONDS) {
      const { fruit } = thrown;
      thrown = null;
      mixingSince = fruits.length === 1 ? clock.now : null;
      setFruits([...fruits, fruit.id]);
      playBlip(mixingSince === null ? 300 : 180, mixingSince === null ? 0.08 : 0.5);
    }

    if (mixingSince !== null && clock.now - mixingSince >= MIXING_SECONDS) {
      mixingSince = null;
      showInBlender();
      playBlip(660, 0.1);
    }
  },

  clickFurniture(furniture) {
    if (furniture.type === BLENDER_TYPE) {
      clickBlender(furniture);

      return true;
    }

    const fruit = FRUITS.find(({ stationType }) => stationType === furniture.type);

    if (fruit) {
      walkUpTo(furniture, () => throwFruit(fruit, furniture));
    }

    return fruit !== undefined;
  },

  listMarkers,

  listFlyingProps(): FlyingProp[] {
    const blender = findBlender();

    if (!thrown || !blender) {
      return [];
    }

    const share = Math.min(1, (clock.now - thrown.startedAt) / THROW_SECONDS);
    const from = getMiddle(thrown.station);
    const to = getMiddle(blender);

    return [
      {
        prop: thrown.fruit.prop,
        x: from.x + (to.x - from.x) * share,
        y: from.y + (to.y - from.y) * share,
        z: THROW_FROM + (THROW_TO - THROW_FROM) * share + Math.sin(share * Math.PI) * THROW_HEIGHT,
      },
    ];
  },
};
