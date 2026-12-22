import type { MazeStyle } from '../maze/dungeon';

/**
 * The storm drains under the night city: wet stone floors and walkways over dark water, between walls of brick, with
 * neon signs that fell down the drains still glowing.
 */
export const TUNNEL_STYLE: MazeStyle = {
  ground: { floor: 'r', track: 'p', strip: 'q' },
  wall: {
    high: [
      ['drainWall', 0, 6],
      ['drainWall', 5, 4],
      ['drainWall', 4, 4],
      ['drainWall', 6, 2],
      ['drainWall', 1, 2],
      ['drainWall', 2, 2],
      ['drainWall', 3, 1],
    ],
    middle: [
      ['brickStub', 0, 4],
      ['brickStub', 1, 1],
    ],
    low: [
      ['drainRail', 0, 9],
      ['drainRail', 1, 1],
    ],
  },
  // Every corner is a piece that joins the wall, so these are never picked.
  corners: { high: [], middle: [], low: [] },
  joints: {
    high: { type: 'drainCorner', looks: 3 },
    middle: { type: 'brickCorner', looks: 1 },
    low: { type: 'railCorner', looks: 1 },
  },
  longWall: { type: 'tunnelArch', rotations: [0, 1] },
  clutter: [
    ['lostUmbrella', 0, 1],
    ['lostUmbrella', 1, 1],
    ['lostUmbrella', 2, 1],
    ['lostBoots', 0, 2],
    ['lostBall', 0, 2],
    ['trafficCone', 0, 1],
  ],
  heap: 'fallenSign',
  fence: 'roadBarrier',
  // The pillars of the storm drains stand all around the map, so nothing else does.
  landmarks: [],
  barricade: 'drainGrate',
  gate: 'drainLadder',
};
