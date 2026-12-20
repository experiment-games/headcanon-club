import { texts } from '../languages/texts';
import { dragonNursery } from '../world/state';
import { createCare } from './care';

/** The big dragon warms the cocoa, so she has to wake up for it. */
const AWAKE = 1;

export const DRAGON_NURSERY = createCare({
  id: 'dragonNursery',
  name: texts.activities.dragonNursery.name,
  icon: 'dragon',
  countLabel: texts.activities.dragonNursery.countLabel,
  home: dragonNursery,
  treats: [
    {
      id: 'cocoa',
      icon: 'cocoa',
      prop: 'cocoa',
      stationType: 'bigDragon',
      stationHeight: 46,
      prepareSeconds: 2,
      workingState: AWAKE,
      thanks: 'flame',
    },
    {
      id: 'blanket',
      icon: 'blanket',
      prop: 'blanket',
      stationType: 'blanketChest',
      stationHeight: 30,
      prepareSeconds: 0.8,
      thanks: 'heart',
    },
    {
      id: 'polish',
      icon: 'polish',
      prop: 'polishCloth',
      stationType: 'polishTable',
      stationHeight: 38,
      prepareSeconds: 1.2,
      thanks: 'star',
    },
  ],
});
