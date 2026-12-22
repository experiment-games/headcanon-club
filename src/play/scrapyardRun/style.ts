import type { MazeStyle } from '../maze/dungeon';

/** The scrapyard: plates and cobbles in a forest, with a wall of scrap, tyres and crates around it. */
export const SCRAPYARD_STYLE: MazeStyle = {
  ground: { floor: 'm', track: '=', strip: ',' },
  wall: {
    high: [
      ['scrapPanel', 0, 6],
      ['scrapPanel', 1, 5],
      ['scrapPanel', 2, 4],
      ['scrapPanel', 3, 4],
      ['tyreStack', 3, 2],
      ['crateStack', 3, 1],
    ],
    middle: [
      ['pipeRail', 0, 4],
      ['tyreStack', 2, 3],
      ['crateStack', 2, 3],
    ],
    low: [
      ['pipeRail', 0, 10],
      ['pipeRail', 1, 3],
      ['pipeRail', 2, 2],
      ['pipeRail', 3, 2],
      ['tyreStack', 0, 1],
      ['crateStack', 0, 1],
    ],
  },
  corners: {
    high: [
      ['tyreStack', 3, 3],
      ['crateStack', 3, 3],
      ['whirligig', 0, 2],
      ['bulbLamp', 0, 2],
    ],
    middle: [
      ['tyreStack', 2, 1],
      ['crateStack', 2, 1],
    ],
    low: [
      ['tyreStack', 0, 2],
      ['tyreStack', 1, 2],
      ['crateStack', 0, 1],
      ['crateStack', 1, 2],
    ],
  },
  // The old fence of the yard looks to the inside of the map from both of the sides at the back.
  longWall: { type: 'yardFence', rotations: [0, 3] },
  clutter: [
    ['tyreStack', 0, 2],
    ['tyreStack', 1, 2],
    ['crateStack', 0, 1],
    ['crateStack', 1, 2],
    ['boulder', 0, 1],
  ],
  heap: 'scrapHeap',
  fence: 'lowFence',
  landmarks: ['giantCog', 'scrapHeap', 'bulbLamp', 'scrapHeap', 'giantCog'],
  barricade: 'scrapGate',
  gate: 'swirlGate',
};
