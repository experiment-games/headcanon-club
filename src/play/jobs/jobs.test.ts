import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { type FruitId, getBlenderLook, type MixId, MIXES } from '../../furniture/blenderContents';
import { CATALOGUE } from '../../furniture/catalogue';
import { canEnchant, listActiveSpells, removeAllEnchantments, SPELL_SECONDS } from '../../magic/enchantments';
import { createRandom } from '../../random';
import { getCoins, restoreWallet } from '../../unlocks';
import type { Furniture } from '../../types';
import { player, sitOn } from '../../world/characters';
import { furnishPublicRooms } from '../../world/publicRooms';
import { removeFurniture } from '../../world/room';
import { goToRoom } from '../../world/rooms';
import { clock, clubhouse, room } from '../../world/state';
import type { Marker } from '../activity';
import { carrying, getHintedProduct, type Product } from '../carrying';
import { getBest, toggleHelp } from '../challenge';
import { LEVEL_NAMES } from '../level';
import { getDoneCount, play, restorePlay } from '../playState';
import { startActivity, stopActivity } from '../runActivity';
import { runFor, runUntil } from '../simulate';
import { customers, listWaitingCustomers } from './customers';
import { JOB_DEFINITIONS, JOBS } from './jobList';
import { getMixedJuice, JUICES } from './juiceKitchen';
import { BOWL_PRODUCTS, getFilledBowl } from './noodleKitchen';
import { getStationTypes } from './stations';
import { tryWand } from './wandTrial';

const [cafe, bookshop, wandShop, juiceBar, noodleStand] = JOBS;
const [{ products: cafeProducts }] = JOB_DEFINITIONS;

function findFurniture(wantedType: string): Furniture {
  return room.furniture.find(({ type }) => type === wantedType)!;
}

/** Throws fruits into the blender until a juice comes out. */
function mix(...fruits: FruitId[]): void {
  for (const fruit of fruits) {
    const blender = findFurniture('blender');
    const { state } = blender;
    play.activity!.clickFurniture!(findFurniture(`${fruit}Crate`));
    runUntil(() => blender.state !== state && blender.state !== 0);
  }

  runUntil(() => getMixedJuice() !== null);
}

const BOWL_STATIONS: Record<string, string> = {
  red: 'redSoupPot',
  green: 'greenSoupPot',
  thin: 'thinNoodleBox',
  thick: 'thickNoodleBox',
  egg: 'eggTray',
  fishCake: 'fishCakeTray',
  mushroom: 'mushroomTray',
};

/** Puts everything in the bowl, one by one. */
function fillBowl(...parts: string[]): void {
  for (const part of parts) {
    const bowl = findFurniture('noodleBowl');
    const { state } = bowl;
    play.activity!.clickFurniture!(findFurniture(BOWL_STATIONS[part]));
    runUntil(() => bowl.state !== state, 8);
  }
}

function pickUp(product: Product): boolean {
  const juice = JUICES.find(({ id }) => id === product.id);

  if (juice) {
    mix(...MIXES[juice.id].fruits);
  }

  const bowl = BOWL_PRODUCTS.find(({ id }) => id === product.id);

  if (bowl) {
    fillBowl(...Object.values(bowl.contents));
  }

  play.activity!.clickFurniture!(findFurniture(product.stationType));

  return runUntil(() => carrying.product === product);
}

function waitForCustomer() {
  runUntil(() => listWaitingCustomers().length > 0);

  return listWaitingCustomers()[0];
}

function serveNextCustomer(): boolean {
  const customer = waitForCustomer();
  pickUp(customer.wantedProduct);
  play.activity!.clickCharacter!(customer.character);

  return runUntil(() => customer.status !== 'waiting');
}

/** What the arrow for new players points at. */
function getPointedTarget() {
  return play.activity!.listMarkers!().find(({ hasArrow }) => hasArrow)?.target;
}

beforeEach(() => {
  goToRoom(clubhouse);
  stopActivity();
  runUntil(() => customers.length === 0);
  restorePlay(undefined);
  restoreWallet();
  furnishPublicRooms();
});

describe.each(JOB_DEFINITIONS.map((definition, i) => ({ ...definition, job: JOBS[i] })))(
  '$name',
  ({ job, ...definition }) => {
    beforeEach(() => {
      goToRoom(job.home);
      startActivity(job);
    });

    it('has a workstation in the room for every product', () => {
      for (const stationType of getStationTypes(definition)) {
        expect(CATALOGUE[stationType]).toBeDefined();
        expect(room.furniture.some(({ type }) => type === stationType)).toBe(true);
      }
    });

    it('can be done from start to finish', () => {
      for (let i = 0; i < 12; i++) {
        expect(serveNextCustomer()).toBe(true);
      }

      expect(getDoneCount(job)).toBe(12);
      expect(getCoins()).toBe(12);
      stopActivity();
      expect(runUntil(() => customers.length === 0)).toBe(true);
      expect(room.characters.some(({ role }) => role === 'customer')).toBe(false);
    });
  },
);

describe('the furniture for a job', () => {
  it('shows what a room is for, until a workstation is missing', () => {
    expect(JOBS.map((job) => job.hasFurnitureFor!(clubhouse))).toEqual([true, true, false, false, false, false]);

    removeFurniture(clubhouse.furniture.find(({ type }) => type === cafeProducts[0].stationType)!);
    expect(JOBS.map((job) => job.hasFurnitureFor!(clubhouse))).toEqual([false, true, false, false, false, false]);
  });
});

describe('customers', () => {
  beforeEach(() => startActivity(cafe, 'easy'));

  it('come more at once when the player has served more', () => {
    play.doneThisTime = 1000;
    runFor(60);

    expect(listWaitingCustomers()).toHaveLength(4);
  });

  it('find a place to stand when there are no seats', () => {
    for (const furniture of room.furniture.filter(({ type }) => CATALOGUE[type].seats)) {
      removeFurniture(furniture);
    }

    expect(serveNextCustomer()).toBe(true);
  });

  it('only accept what they want, and show where to get it', () => {
    const customer = waitForCustomer();
    const otherProduct = cafeProducts.find((product) => product !== customer.wantedProduct)!;
    pickUp(otherProduct);
    play.activity!.clickCharacter!(customer.character);
    expect(getHintedProduct()).toBe(customer.wantedProduct);
    runFor(5);

    expect(customer.status).toBe('waiting');
    expect(carrying.product).toBe(otherProduct);
  });

  it('are still there for the player to greet when they do not want anything', () => {
    const customer = waitForCustomer();
    serveNextCustomer();

    expect(play.activity!.clickCharacter!(customer.character)).toBe(false);
  });
});

describe('the patience of customers', () => {
  const listPatience = () =>
    play.activity!.listMarkers!()
      .filter(({ kind }) => kind === 'wish')
      .map(({ patience }) => patience);

  function measurePatience(hasHelp = false): number {
    if (hasHelp) {
      toggleHelp();
    }

    const customer = waitForCustomer();
    const startedAt = clock.now;
    runUntil(() => customer.status === 'leaving', 300);

    return clock.now - startedAt;
  }

  afterEach(() => vi.restoreAllMocks());

  it('never ends at the easiest level', () => {
    startActivity(cafe, 'easy');
    const customer = waitForCustomer();
    runFor(300);

    expect(customer.status).toBe('waiting');
    expect(customers).toHaveLength(1);
    expect(listPatience()).toEqual([undefined]);
  });

  it.each(['medium', 'hard', 'veryHard'] as const)(
    'runs out at %s, after which they leave and someone else comes',
    (level) => {
      startActivity(cafe, level);
      serveNextCustomer();
      const customer = waitForCustomer();
      const [patience] = listPatience();
      runFor(10);
      expect(listPatience()[0]).toBeLessThan(patience!);

      expect(runUntil(() => customer.status === 'leaving')).toBe(true);
      expect(play.mistakeCount).toBe(1);
      expect(play.activity!.clickCharacter!(customer.character)).toBe(false);
      expect(runUntil(() => !customers.includes(customer))).toBe(true);
      expect(waitForCustomer()).not.toBe(customer);
      expect([getCoins(), getBest(cafe, level)]).toEqual([1, 1]);
    },
  );

  it('is shorter at a harder level, and longer with help', () => {
    startActivity(cafe, 'medium');
    const medium = measurePatience();
    startActivity(cafe, 'hard');
    const hard = measurePatience();
    stopActivity();
    startActivity(cafe, 'hard');
    const hardWithHelp = measurePatience(true);
    stopActivity();
    startActivity(cafe, 'veryHard');
    const veryHard = measurePatience();

    expect(veryHard).toBeLessThan(hard);
    expect(hard).toBeLessThan(medium);
    expect(hardWithHelp).toBeGreaterThan(hard);
  });

  describe.each(JOBS)('in the $name', (job) => {
    it.each(LEVEL_NAMES)('is enough for someone who is quick at %s, also when it is busy', (level) => {
      vi.spyOn(Math, 'random').mockImplementation(createRandom(1));
      goToRoom(job.home);
      startActivity(job, level);
      play.doneThisTime = 1000;

      for (let i = 0; i < 40; i++) {
        expect(serveNextCustomer()).toBe(true);
      }

      expect(getBest(job, level)).toBe(40);
    });
  });
});

describe('the player', () => {
  beforeEach(() => startActivity(cafe));

  it('is shown what to do for the first customers only', () => {
    const customer = waitForCustomer();
    expect(getPointedTarget()).toMatchObject({ type: customer.wantedProduct.stationType });
    pickUp(customer.wantedProduct);
    expect(getPointedTarget()).toBe(customer.character);

    serveNextCustomer();
    serveNextCustomer();
    waitForCustomer();
    expect(getPointedTarget()).toBeUndefined();
  });

  it('gets nothing when walking away too soon', () => {
    play.activity!.clickFurniture!(findFurniture('coffeeMachine'));
    runUntil(() => carrying.preparation !== null);
    player.path = [{ x: player.x, y: player.y }];
    runFor(5);

    expect(carrying.product).toBeNull();
  });

  it('puts everything down when stopping, or when starting something else', () => {
    pickUp(cafeProducts[0]);
    startActivity(bookshop);

    expect(carrying.product).toBeNull();
    expect(player.heldProp).toBeNull();
    expect(play.activity).toBe(bookshop);
  });
});

describe('a wand', () => {
  const listEnchanted = () => room.furniture.filter((furniture) => listActiveSpells(furniture).length > 0);
  const stationTypes = JOB_DEFINITIONS[2].products.map(({ stationType }) => stationType);

  beforeEach(() => {
    goToRoom(wandShop.home);
    removeAllEnchantments();
    startActivity(wandShop);
  });

  it('is tried out right away, on anything but a workstation', () => {
    for (let i = 0; i < 12; i++) {
      removeAllEnchantments();
      expect(serveNextCustomer()).toBe(true);
      const tried = listEnchanted();

      expect(tried).toHaveLength(1);
      expect(stationTypes).not.toContain(tried[0].type);
    }
  });

  it('is never tried out on a seat with someone in it', () => {
    const sofa = findFurniture('sofa');
    sitOn(player, sofa);

    for (let i = 0; i < room.furniture.length; i++) {
      tryWand(player, stationTypes);
    }

    expect(sofa.occupants).toContain(player);
    expect(listEnchanted()).not.toContain(sofa);
    expect(listEnchanted().length).toBeGreaterThan(5);
  });

  it('never ends the magic of another customer', () => {
    const free = room.furniture.filter(
      (piece) => canEnchant(piece) && !piece.occupants.some(Boolean) && !stationTypes.includes(piece.type),
    );

    for (let i = 0; i < free.length + 3; i++) {
      tryWand(player, stationTypes);
      expect(listEnchanted()).toHaveLength(Math.min(i + 1, free.length));
    }

    clock.now += SPELL_SECONDS;
    expect(listEnchanted()).toHaveLength(0);
  });
});

describe('the juice bar', () => {
  const getBlender = () => findFurniture('blender');
  const listMarked = (isShown: (marker: Marker) => boolean | undefined) =>
    play.activity!.listMarkers!()
      .filter(isShown)
      .map(({ target }) => ('type' in target ? target.type : 'customer'));

  beforeEach(() => {
    goToRoom(juiceBar.home);
    startActivity(juiceBar);
  });

  it('mixes the colours of two fruits, in any order', () => {
    const results = (
      [
        ['strawberry', 'strawberry'],
        ['pineapple', 'strawberry'],
        ['strawberry', 'pineapple'],
        ['blueberry', 'pineapple'],
        ['blueberry', 'strawberry'],
      ] as const
    ).map((fruits) => {
      mix(...fruits);

      return getMixedJuice()?.id;
    });

    expect(results).toEqual(['redJuice', 'orangeJuice', 'orangeJuice', 'greenJuice', 'purpleJuice']);
  });

  it('shows in the blender what is in it, and empties it into a glass', () => {
    expect(getBlender().state).toBe(0);
    mix('pineapple', 'blueberry');
    expect(getBlenderLook(getBlender().state)).toMatchObject({ colour: MIXES.greenJuice.colour, isMixing: false });

    play.activity!.clickFurniture!(getBlender());
    runUntil(() => carrying.product !== null);
    expect([carrying.product?.id, getBlender().state]).toEqual(['greenJuice', 0]);
  });

  it('throws away a single fruit that the player does not want after all', () => {
    play.activity!.clickFurniture!(findFurniture('blueberryCrate'));
    runUntil(() => getBlender().state !== 0);
    play.activity!.clickFurniture!(getBlender());

    expect(runUntil(() => getBlender().state === 0)).toBe(true);
    expect(carrying.product).toBeNull();
  });

  it('leads a new player through every step', () => {
    const { character, wantedProduct } = waitForCustomer();
    const { fruits } = MIXES[wantedProduct.id as MixId];

    for (const fruit of fruits) {
      const [station] = listMarked(({ hasArrow }) => hasArrow);
      expect(station).toBe(`${fruit}Crate`);
      const { state } = getBlender();
      play.activity!.clickFurniture!(findFurniture(station));
      runUntil(() => getBlender().state !== state && getBlender().state !== 0);
    }

    runUntil(() => getMixedJuice() !== null);
    expect(listMarked(({ hasArrow }) => hasArrow)).toEqual(['blender']);
    play.activity!.clickFurniture!(getBlender());
    runUntil(() => carrying.product !== null);
    expect(getPointedTarget()).toBe(character);
  });

  it('shows which fruits a juice needs to who asks the customer', () => {
    const { character, wantedProduct } = waitForCustomer();
    play.activity!.clickCharacter!(character);
    const { fruits } = MIXES[wantedProduct.id as MixId];

    expect(new Set(listMarked(({ isHinted }) => isHinted))).toEqual(new Set(fruits.map((fruit) => `${fruit}Crate`)));
  });

  it('has its customers close by, also when all seats are taken', () => {
    play.doneThisTime = 1000;
    runUntil(() => listWaitingCustomers().length === 4);

    for (const { character } of listWaitingCustomers()) {
      expect(Math.hypot(character.x - getBlender().x, character.y - getBlender().y)).toBeLessThan(10);
    }
  });

  it('leaves the blender empty at the end', () => {
    mix('strawberry', 'blueberry');
    stopActivity();

    expect(getBlender().state).toBe(0);
    expect(getMixedJuice()).toBeNull();
  });
});

describe('the noodle stand', () => {
  const getIcon = (customer: ReturnType<typeof waitForCustomer>) =>
    play.activity!.listMarkers!().find(({ target }) => target === customer.character)?.icon;

  beforeEach(() => goToRoom(noodleStand.home));

  it('takes everything in any order, and swaps what is of the same kind', () => {
    startActivity(noodleStand);
    fillBowl('egg', 'thin', 'red');
    expect(getFilledBowl()?.id).toBe('redThinEggBowl');
    fillBowl('green', 'mushroom');

    expect(getFilledBowl()?.id).toBe('greenThinMushroomBowl');
    stopActivity();
    expect(findFurniture('noodleBowl').state).toBe(0);
  });

  it('always shows what someone ordered at the easiest level', () => {
    startActivity(noodleStand, 'easy');
    const customer = waitForCustomer();
    runFor(60);

    expect(getIcon(customer)).toBe(customer.wantedProduct.icon);
  });

  it('lets the player remember an order at hard, or ask again', () => {
    startActivity(noodleStand, 'hard');
    const customer = waitForCustomer();
    expect(getIcon(customer)).toBe(customer.wantedProduct.icon);
    runFor(7);
    expect(getIcon(customer)).toBe('speech');

    play.activity!.clickCharacter!(customer.character);
    expect(getIcon(customer)).toBe(customer.wantedProduct.icon);
    runFor(7);
    toggleHelp();
    expect(getIcon(customer)).toBe(customer.wantedProduct.icon);
  });
});

describe('the orders in a job where nobody has to remember them at hard', () => {
  const getIcon = (customer: ReturnType<typeof waitForCustomer>) =>
    play.activity!.listMarkers!().find(({ target }) => target === customer.character)?.icon;

  it('stay visible at hard', () => {
    startActivity(cafe, 'hard');
    const customer = waitForCustomer();
    runFor(20);

    expect(getIcon(customer)).toBe(customer.wantedProduct.icon);
  });

  it('have to be remembered at very hard, or asked again', () => {
    startActivity(cafe, 'veryHard');
    const customer = waitForCustomer();
    expect(getIcon(customer)).toBe(customer.wantedProduct.icon);
    runFor(7);
    expect(getIcon(customer)).toBe('speech');

    play.activity!.clickCharacter!(customer.character);
    expect(getIcon(customer)).toBe(customer.wantedProduct.icon);
  });
});

describe('what was made', () => {
  it('goes from the hand of the player to that of the customer', () => {
    startActivity(cafe);
    const { character, wantedProduct } = waitForCustomer();
    pickUp(wantedProduct);
    expect(player.heldProp).toBe(wantedProduct.prop);

    play.activity!.clickCharacter!(character);
    runUntil(() => carrying.product === null);
    expect(player.heldProp).toBeNull();
    expect(character.heldProp).toBe(wantedProduct.prop);
  });
});
