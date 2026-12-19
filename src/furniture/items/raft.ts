import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';
import { addRaft, RAFT_DECK } from '../raftShape';

export default {
  name: 'Raft',
  category: 'scenery',
  width: 2,
  depth: 2,
  isOnWater: true,
  // It belongs to the race, so nobody makes it float away.
  isBuilding: true,
  useTile: [0, -1],
  standingHeight: RAFT_DECK,
  build: (shapes) => addRaft(shapes, { x: 1, y: 1 }, COLOURS.mustard),
} satisfies SolidDefinition;
