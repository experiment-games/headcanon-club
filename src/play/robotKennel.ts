import { texts } from '../languages/texts';
import { robotKennel } from '../world/state';
import { createCare } from './care';

export const ROBOT_KENNEL = createCare({
  id: 'robotKennel',
  name: texts.activities.robotKennel.name,
  icon: 'robot',
  countLabel: texts.activities.robotKennel.countLabel,
  home: robotKennel,
  treats: [
    {
      id: 'oil',
      icon: 'oilCan',
      prop: 'oilCan',
      stationType: 'oilBarrel',
      stationHeight: 52,
      prepareSeconds: 1,
      thanks: 'note',
    },
    {
      id: 'battery',
      icon: 'battery',
      prop: 'battery',
      stationType: 'batteryCharger',
      stationHeight: 54,
      prepareSeconds: 1.8,
      workingState: 1,
      thanks: 'star',
    },
    {
      id: 'polish',
      icon: 'polish',
      prop: 'polishCloth',
      stationType: 'polishTable',
      stationHeight: 38,
      prepareSeconds: 1.2,
      thanks: 'heart',
    },
  ],
});
