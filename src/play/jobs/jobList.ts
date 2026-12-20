import { texts } from '../../languages/texts';
import { createJob } from './createJob';
import { clubhouse, nightCity, pirateCove, wandShop, workshop } from '../../world/state';
import type { JobDefinition } from './definition';
import { JUICE_KITCHEN, JUICES } from './juiceKitchen';
import { BOWL_PRODUCTS, NOODLE_KITCHEN } from './noodleKitchen';
import { tryWand } from './wandTrial';

const CAFE: JobDefinition = {
  id: 'cafe',
  name: texts.activities.cafe.name,
  icon: 'coffee',
  home: clubhouse,
  products: [
    {
      id: 'coffee',
      icon: 'coffee',
      prop: 'coffee',
      stationType: 'coffeeMachine',
      stationHeight: 57,
      prepareSeconds: 2,
    },
    { id: 'cake', icon: 'cake', prop: 'cake', stationType: 'cakeDisplay', stationHeight: 57, prepareSeconds: 0.8 },
  ],
  customersSit: true,
  staySeconds: 7,
};

const BOOKSHOP: JobDefinition = {
  id: 'bookshop',
  name: texts.activities.bookshop.name,
  icon: 'book',
  home: clubhouse,
  products: [
    { id: 'book', icon: 'book', prop: 'book', stationType: 'shelf', stationHeight: 50, prepareSeconds: 1.6 },
    { id: 'comic', icon: 'comic', prop: 'comic', stationType: 'comicRack', stationHeight: 42, prepareSeconds: 0.8 },
  ],
  customersSit: false,
  staySeconds: 1.5,
};

/** All wands do the same, so customers only choose what they like the look of. */
const WANDS: JobDefinition['products'] = [
  {
    id: 'starWand',
    icon: 'starWand',
    prop: 'starWand',
    stationType: 'starJar',
    stationHeight: 52,
    prepareSeconds: 1.4,
    workingState: 1,
  },
  {
    id: 'flowerWand',
    icon: 'flowerWand',
    prop: 'flowerWand',
    stationType: 'wandTree',
    stationHeight: 66,
    prepareSeconds: 1,
    workingState: 1,
  },
  {
    id: 'crystalWand',
    icon: 'crystalWand',
    prop: 'crystalWand',
    stationType: 'crystalRock',
    stationHeight: 46,
    prepareSeconds: 1.4,
    workingState: 1,
  },
];

const WAND_SHOP: JobDefinition = {
  id: 'wandShop',
  name: texts.activities.wandShop.name,
  icon: 'wand',
  home: wandShop,
  products: WANDS,
  customersSit: false,
  staySeconds: 3,
  onServed(customer) {
    tryWand(
      customer,
      WANDS.map(({ stationType }) => stationType),
    );
  },
};

const JUICE_BAR: JobDefinition = {
  id: 'juiceBar',
  name: texts.activities.juiceBar.name,
  icon: 'orangeJuice',
  home: pirateCove,
  products: JUICES,
  kitchen: JUICE_KITCHEN,
  customersSit: true,
  staySeconds: 7,
};

const NOODLE_STAND: JobDefinition = {
  id: 'noodles',
  name: texts.activities.noodles.name,
  icon: 'noodles',
  home: nightCity,
  products: BOWL_PRODUCTS,
  kitchen: NOODLE_KITCHEN,
  hidesOrders: true,
  customersSit: true,
  staySeconds: 7,
};

/** Customers need a part for something that they want to repair. */
const REPAIR_SHOP: JobDefinition = {
  id: 'repairShop',
  name: texts.activities.repairShop.name,
  icon: 'wrench',
  home: workshop,
  products: [
    {
      id: 'cog',
      icon: 'cog',
      prop: 'cogPart',
      stationType: 'cogPress',
      stationHeight: 60,
      prepareSeconds: 1.8,
      workingState: 1,
    },
    {
      id: 'bulb',
      icon: 'bulb',
      prop: 'bulb',
      stationType: 'bulbOven',
      stationHeight: 62,
      prepareSeconds: 1.4,
      workingState: 1,
    },
    {
      id: 'spring',
      icon: 'spring',
      prop: 'spring',
      stationType: 'springWinder',
      stationHeight: 56,
      prepareSeconds: 1.2,
      workingState: 1,
    },
  ],
  hidesOrders: true,
  customersSit: false,
  staySeconds: 2.5,
};

/** Ids are in saved games, so don't rename them. */
export const JOB_DEFINITIONS: JobDefinition[] = [CAFE, BOOKSHOP, WAND_SHOP, JUICE_BAR, NOODLE_STAND, REPAIR_SHOP];

export const JOBS = JOB_DEFINITIONS.map(createJob);
