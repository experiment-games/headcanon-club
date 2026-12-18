import type { JobDefinition } from './definition';

const CAFE: JobDefinition = {
  id: 'cafe',
  name: 'Café',
  icon: 'coffee',
  products: [
    { id: 'coffee', icon: 'coffee', stationType: 'coffeeMachine', stationHeight: 57, prepareSeconds: 2 },
    { id: 'cake', icon: 'cake', stationType: 'cakeDisplay', stationHeight: 57, prepareSeconds: 0.8 },
  ],
  customersSit: true,
  staySeconds: 7,
};

const BOOKSHOP: JobDefinition = {
  id: 'bookshop',
  name: 'Bookshop',
  icon: 'book',
  products: [
    { id: 'book', icon: 'book', stationType: 'shelf', stationHeight: 50, prepareSeconds: 1.6 },
    { id: 'comic', icon: 'comic', stationType: 'comicRack', stationHeight: 42, prepareSeconds: 0.8 },
  ],
  customersSit: false,
  staySeconds: 1.5,
};

/** Every job, in the order in which they are offered. Ids are in saved games, so don't rename them. */
export const JOBS: JobDefinition[] = [CAFE, BOOKSHOP];
