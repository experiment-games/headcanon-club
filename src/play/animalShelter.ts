import { texts } from '../languages/texts';
import { shelter } from '../world/state';
import { createCare } from './care';

export const ANIMAL_SHELTER = createCare({
  id: 'animalShelter',
  name: texts.activities.animalShelter.name,
  icon: 'paw',
  countLabel: texts.activities.animalShelter.countLabel,
  home: shelter,
  treats: [
    {
      id: 'petFood',
      icon: 'petFood',
      prop: 'petBowl',
      stationType: 'petFoodCupboard',
      stationHeight: 34,
      prepareSeconds: 1.4,
      thanks: 'heart',
    },
    {
      id: 'brush',
      icon: 'brush',
      prop: 'brush',
      stationType: 'groomingTable',
      stationHeight: 34,
      prepareSeconds: 1,
      thanks: 'heart',
    },
    {
      id: 'toy',
      icon: 'toy',
      prop: 'toyBall',
      stationType: 'toyBasket',
      stationHeight: 28,
      prepareSeconds: 0.8,
      thanks: 'heart',
    },
  ],
});
