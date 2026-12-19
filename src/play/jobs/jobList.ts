import { createJob } from './createJob';
import type { JobDefinition } from './definition';

const CAFE: JobDefinition = {
  id: 'cafe',
  name: 'Café',
  icon: 'coffee',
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
  name: 'Bookshop',
  icon: 'book',
  products: [
    { id: 'book', icon: 'book', prop: 'book', stationType: 'shelf', stationHeight: 50, prepareSeconds: 1.6 },
    { id: 'comic', icon: 'comic', prop: 'comic', stationType: 'comicRack', stationHeight: 42, prepareSeconds: 0.8 },
  ],
  customersSit: false,
  staySeconds: 1.5,
};

/** Ids are in saved games, so don't rename them. */
export const JOB_DEFINITIONS: JobDefinition[] = [CAFE, BOOKSHOP];

export const JOBS = JOB_DEFINITIONS.map(createJob);
