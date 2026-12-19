import type { BotLineKind } from '../chat/botLines';
import type { IconName } from '../drawing/icons';
import type { Room } from '../types';
import { addFurniture, switchRoom } from './room';
import {
  castle,
  castleHall,
  clubhouse,
  dragonNursery,
  greenhouse,
  grounds,
  gym,
  pirateCove,
  robeTower,
  room as currentRoom,
  shelter,
  sportsGrounds,
  wandShop,
} from './state';

type Placement = [type: string, x: number, y: number, rotation: number];

export interface PublicRoom {
  /** Ids are in saved games, so don't rename them. */
  id: string;
  name: string;
  icon: IconName;
  /** The item that leads here. It stands outside, on the grounds or behind a gate of those. Null for the grounds. */
  building: string | null;
  room: Room;
  /** What the guests talk about here. */
  smallTalk: BotLineKind;
  furniture: Placement[];
}

function createArea(type: string, minX: number, minY: number, width: number, depth: number): Placement[] {
  return Array.from({ length: width * depth }, (_value, i) => [
    type,
    minX + (i % width),
    minY + Math.floor(i / width),
    0,
  ]);
}

function placeAll(type: string, places: [x: number, y: number][]): Placement[] {
  return places.map(([x, y]) => [type, x, y, 0]);
}

/** A row of pieces that are each as long as the step, along x for rotation 1 and along y for rotation 0. */
function placeRow(type: string, x: number, y: number, count: number, step: number, rotation: 0 | 1): Placement[] {
  return Array.from({ length: count }, (_value, i) =>
    rotation ? [type, x + i * step, y, rotation] : [type, x, y + i * step, rotation],
  );
}

/** Tall things stand at the back, because they hide what is behind them. */
const GROUNDS_FURNITURE: Placement[] = [
  ['clubhouse', 3, 3, 0],
  ['animalHouse', 1, 13, 0],
  ['guesthouse', 1, 21, 0],
  ['glasshouse', 12, 1, 1],
  ['gymHall', 20, 1, 1],
  ['sportsGate', 29, 1, 1],

  // The gate to the castle, at the bottom of the steps
  ['castleGate', 41, 5, 2],
  ['lowCastleWall', 41, 2, 0],
  ['lowCastleWall', 41, 8, 0],
  ['brazier', 40, 4, 0],
  ['brazier', 40, 8, 0],

  // Square, with a view over the lake
  ['fountain', 13, 13, 0],
  ['gardenBench', 11, 13, 0],
  ['gardenBench', 15, 11, 1],
  ['gardenBench', 17, 12, 0],
  ['gardenBench', 13, 17, 1],

  // Lake
  ['fishingSpot', 25, 24, 0],
  ['shovelBarrel', 17, 14, 0],
  ['mooring', 19, 28, 0],
  ['rowingBoat', 20, 28, 0],
  ['gardenBench', 24, 10, 1],
  ['gardenBench', 34, 10, 1],
  ['gardenBench', 13, 27, 0],

  // Gate
  ['busStop', 7, 33, 0],
  ['gardenBench', 6, 31, 0],

  ...placeAll('tree', [
    [1, 1],
    [0, 4],
    [0, 7],
    [1, 10],
    [4, 0],
    [7, 0],
    [9, 1],
    [17, 1],
    [26, 0],
    [1, 18],
    [1, 26],
    [33, 1],
    [37, 0],
    [4, 28],
    [1, 32],
    [4, 35],
  ]),
  ...placeAll('pine', [
    [0, 10],
    [0, 12],
    [0, 13],
    [0, 17],
    [0, 20],
    [0, 23],
    [3, 11],
    [4, 19],
    [10, 0],
    [11, 0],
    [12, 0],
    [17, 0],
    [19, 0],
    [19, 3],
    [25, 0],
    [32, 0],
    [35, 3],
    [40, 1],
    [43, 3],
    [0, 29],
    [3, 31],
    [0, 35],
  ]),
  ...placeAll('birch', [
    [6, 12],
    [6, 27],
    [21, 9],
    [36, 9],
    [10, 22],
  ]),
  ...placeAll('bush', [
    [11, 10],
    [22, 9],
    [31, 9],
    [42, 9],
    [37, 11],
    [21, 13],
    [10, 30],
    [7, 20],
    [6, 35],
  ]),
  ...placeAll('boulder', [
    [13, 33],
    [38, 11],
    [29, 13],
    [43, 10],
  ]),
  ...placeAll('reeds', [
    [13, 24],
    [13, 29],
    [22, 13],
    [33, 13],
    [42, 12],
  ]),
  ...placeAll('streetLamp', [
    [8, 4],
    [7, 10],
    [10, 8],
    [7, 18],
    [19, 8],
    [28, 8],
    [34, 4],
    [10, 20],
    [10, 26],
    [10, 32],
    [20, 23],
  ]),
  ...placeAll('flowerPots', [
    [8, 5],
    [8, 8],
    [5, 13],
    [5, 17],
    [5, 21],
    [5, 25],
    [12, 5],
    [16, 5],
    [20, 6],
    [24, 6],
  ]),
  ...placeAll('hedge', [
    [7, 36],
    [7, 37],
    [10, 36],
    [10, 37],
  ]),
];

/** High walls at the back and low ones at the front, so that they never hide anyone. */
const CASTLE_WALLS: Placement[] = [
  ['castleTower', 0, 0, 0],
  ...placeRow('castleWall', 0, 3, 4, 3, 0),
  ['castleGate', 0, 15, 0],
  ...placeRow('castleWall', 0, 18, 3, 3, 0),
  ['castleTower', 0, 27, 0],
  ...placeRow('castleWall', 3, 0, 10, 3, 1),
  ['castleTower', 33, 0, 0],
  ...placeRow('lowCastleWall', 3, 29, 10, 3, 1),
  ...placeRow('lowCastleWall', 35, 3, 8, 3, 0),

  // Around the terrace of the hall
  ...placeRow('lowCastleWall', 10, 11, 2, 3, 1),
  ...placeRow('lowCastleWall', 19, 11, 2, 3, 1),
];

const CASTLE_FURNITURE: Placement[] = [
  ...CASTLE_WALLS,

  // Hall on its terrace, behind the bridge
  ['castleTower', 10, 6, 0],
  ['castleHall', 13, 2, 1],
  ['castleTower', 22, 3, 0],
  ...placeAll('brazier', [
    [15, 9],
    [19, 9],
    [15, 14],
    [19, 14],
    [2, 14],
    [8, 18],
  ]),
  ...placeAll('flowerPots', [
    [10, 10],
    [23, 9],
    [14, 19],
    [20, 19],
    [14, 24],
    [20, 24],
  ]),

  ['crookedTower', 3, 4, 0],
  ['dragonHouse', 1, 19, 0],
  ['wandShop', 25, 2, 1],

  // Yard for the brooms
  ['broomShed', 28, 2, 1],
  ['broomCircle', 28, 6, 0],
  ['brazier', 25, 7, 0],
  ['brazier', 33, 7, 0],
  ['gardenBench', 33, 9, 2],

  // Garden
  ['fountain', 16, 21, 0],
  ['gardenBench', 14, 21, 0],
  ['gardenBench', 20, 21, 2],
  ...placeRow('hedge', 12, 19, 6, 1, 0),
  ...placeRow('hedge', 22, 19, 6, 1, 0),

  ...placeAll('tree', [
    [3, 9],
    [4, 27],
    [25, 19],
    [30, 22],
    [25, 25],
  ]),
  ...placeAll('pine', [
    [8, 2],
    [8, 5],
    [9, 8],
    [2, 8],
    [3, 2],
    [3, 25],
    [31, 26],
  ]),
  ...placeAll('birch', [
    [9, 18],
    [28, 18],
  ]),
  ...placeAll('bush', [
    [9, 4],
    [2, 12],
    [5, 26],
    [10, 27],
    [23, 27],
    [33, 20],
    [27, 23],
  ]),
  ...placeAll('boulder', [
    [8, 20],
    [33, 24],
  ]),
];

// Nothing is ever added to a public room, so each needs everything for the activities that have it as their home.

const CLUBHOUSE_FURNITURE: Placement[] = [
  // Lounge
  ['shelf', 0, 1, 0],
  ['shelf', 0, 2, 0],
  ['comicRack', 0, 3, 0],
  ['plant', 0, 0, 0],
  ['lamp', 2, 1, 0],
  ['sofa', 2, 2, 0],
  ['rug', 3, 2, 0],
  ['coffee', 4, 2, 0],
  ['armchair', 6, 2, 2],
  ['armchair', 4, 4, 3],

  // Back wall and bar
  ['tank', 2, 0, 1],
  ['plant', 4, 0, 0],
  ['jukebox', 5, 0, 1],
  ['arcade', 6, 0, 1],
  ['cakeDisplay', 8, 1, 1],
  ['coffeeMachine', 9, 1, 1],
  ['counter', 10, 1, 1],
  ['stool', 8, 2, 3],
  ['stool', 9, 2, 3],
  ['stool', 10, 2, 3],

  // Café corner
  ['table', 2, 7, 0],
  ['chair', 1, 7, 0],
  ['chair', 3, 7, 2],
  ['chair', 2, 8, 3],

  // Other corners
  ['lamp', 0, 9, 0],
  ['plant', 10, 9, 0],
  ['lamp', 10, 4, 0],

  ...createArea('dance', 6, 5, 3, 3),

  // Walls
  ['painting', 0, 1, 0],
  ['window', 0, 7, 0],
  ['window', 1, 0, 1],
  ['neonSign', 4, 0, 1],
  ['window', 7.5, 0, 1],
];

const GREENHOUSE_FURNITURE: Placement[] = [
  // Everything to look after plants, along the back wall
  ['plant', 0, 0, 0],
  ['seedStand', 1, 0, 1],
  ['pottingBench', 3, 0, 1],
  ['compostBin', 6, 0, 1],
  ['waterBarrel', 8, 0, 1],
  ['lemonTree', 10, 0, 0],

  ['planter', 3, 2, 0],
  ['planter', 5, 2, 0],
  ['planter', 7, 2, 0],
  ['planter', 3, 4, 0],
  ['planter', 5, 4, 0],
  ['planter', 7, 4, 0],

  ['flowerPots', 0, 2, 0],
  ['lamp', 0, 3, 0],
  ['lemonTree', 10, 5, 0],
  ['lamp', 10, 3, 0],

  // Lawn around the fountain
  ...createArea('gardenPath', 0, 5, 10, 1),
  ...createArea('grass', 0, 6, 6, 5),
  ['fountain', 2, 7, 0],
  ['gardenBench', 0, 7, 0],
  ['lemonTree', 0, 10, 0],
  ['flowerPots', 2, 10, 0],
  ['lamp', 5, 7, 0],

  // Walls
  ['window', 0, 1.5, 0],
  ['hangingPlants', 0, 6, 0],
  ['trellis', 0, 8.5, 0],
  ['window', 0.5, 0, 1],
  ['fairyLights', 3, 0, 1],
  ['window', 7.5, 0, 1],
];

const GYM_FURNITURE: Placement[] = [
  ['court', 3, 0, 1],
  ['hoop', 5, 0, 1],
  ['ballRack', 9, 0, 1],
  ['waterCooler', 1, 0, 1],

  // Changing corner
  ['lockers', 0, 1, 0],
  ['lockers', 0, 3, 0],
  ['gymBench', 0, 7, 0],

  // Mats and games
  ['gymMat', 8, 7, 0],
  ['gymMat', 6, 7, 0],
  ['foosball', 2, 8, 1],
  ['plant', 10, 9, 0],
  ['lamp', 10, 4, 0],
  ['lamp', 0, 9, 0],
  ['lamp', 0, 0, 0],

  // Walls
  ['pennants', 0, 6.5, 0],
  ['window', 1, 0, 1],
  ['window', 7.5, 0, 1],
];

const SHELTER_FURNITURE: Placement[] = [
  // Everything to look after animals, along the back walls
  ['catTree', 4, 1, 0],
  ['petFoodCupboard', 5, 0, 1],
  ['groomingTable', 7, 0, 1],
  ['dogHouse', 9, 0, 1],
  ['toyBasket', 2, 4, 1],
  ['plant', 0, 4, 0],

  // Places to sit, for people and for animals
  ['sofa', 0, 8, 0],
  ['petBowls', 10, 5, 0],
  ['pawRug', 6, 6, 0],
  ['petBed', 5, 4, 0],
  ['petBed', 8, 3, 0],
  ['petBed', 9, 6, 0],
  ['petBed', 8, 9, 0],
  ['petBed', 5, 9, 0],
  ['petBed', 3, 7, 0],

  // Corners
  ['lamp', 3, 4, 0],
  ['lamp', 10, 3, 0],
  ['lamp', 0, 10, 0],
  ['lamp', 10, 9, 0],
  ['flowerPots', 4, 3, 0],

  // Walls
  ['fairyLights', 4, 0, 0],
  ['window', 4.5, 0, 1],
  ['petPortraits', 7.5, 0, 1],
  ['window', 1, 4, 1],
  ['bunting', 0, 8, 0],
];

const CASTLE_HALL_FURNITURE: Placement[] = [
  // Library, along the back walls
  ['candleStand', 5, 0, 0],
  ['shelf', 5, 1, 0],
  ['shelf', 5, 2, 0],
  ['shelf', 6, 0, 1],
  ['shelf', 7, 0, 1],
  ['shelf', 8, 0, 1],
  ['candleStand', 9, 0, 0],
  ['fireplace', 10, 0, 1],
  ['candleStand', 12, 0, 0],
  ['shelf', 13, 0, 1],
  ['shelf', 14, 0, 1],
  ['shelf', 15, 0, 1],
  ['plant', 16, 0, 0],
  ['candleStand', 19, 0, 0],
  ['armchair', 9, 2, 0],
  ['armchair', 12, 2, 2],
  ['candleStand', 0, 4, 0],
  ['shelf', 1, 4, 1],
  ['shelf', 2, 4, 1],
  ['shelf', 3, 4, 1],

  // The middle of the hall
  ['magicCircle', 8, 7, 0],
  ['cauldron', 10, 9, 0],
  ['jarShelf', 4, 4, 1],
  ['candleStand', 7, 5, 0],
  ['candleStand', 13, 5, 0],
  ['candleStand', 6, 11, 0],

  // Next to the door
  ['piano', 0, 6, 0],
  ['starRug', 2, 7, 0],
  ['candleStand', 0, 11, 0],
  ['plant', 0, 12, 0],

  // Corners to sit in
  ['table', 3, 14, 0],
  ['chair', 2, 14, 0],
  ['chair', 4, 14, 2],
  ['table', 17, 8, 0],
  ['chair', 17, 7, 1],
  ['chair', 17, 9, 3],
  ['table', 14, 13, 0],
  ['chair', 13, 13, 0],
  ['chair', 15, 13, 2],
  ['candleStand', 17, 12, 0],
  ['crystalBall', 18, 4, 0],
  ['sofa', 9, 14, 3],
  ['candleStand', 7, 14, 0],

  // Walls
  ['castleWindow', 0, 5.5, 0],
  ['pennants', 0, 11, 0],
  ['castleWindow', 0, 14, 0],
  ['castleWindow', 1.5, 4, 1],
  ['pennants', 5.5, 0, 1],
  ['castleWindow', 10, 0, 1],
  ['pennants', 12.5, 0, 1],
  ['castleWindow', 17, 0, 1],
];

const ROBE_TOWER_FURNITURE: Placement[] = [
  ['robeStand', 2, 0, 1],
  ['robeStand', 0, 4, 0],
  ['standingMirror', 4, 0, 1],
  ['standingMirror', 6, 0, 1],
  ['candleStand', 0, 0, 0],
  ['plant', 0, 6, 0],
  ['starRug', 2, 2, 0],
  ['sofa', 6, 3, 2],
  ['lamp', 6, 5, 0],

  // Walls
  ['castleWindow', 2, 0, 1],
  ['pennants', 4, 0, 1],
  ['castleWindow', 0, 0.5, 0],
];

const DRAGON_NURSERY_FURNITURE: Placement[] = [
  // The big dragon, with everything to look after the little ones along the back walls
  ['bigDragon', 5, 0, 1],
  ['dragonEgg', 4, 0, 0],
  ['dragonEgg', 9, 0, 0],
  ['brazier', 10, 0, 0],
  ['brazier', 0, 4, 0],
  ['blanketChest', 3, 4, 1],
  ['polishTable', 0, 5, 0],

  // Places to sit, for people and for dragons
  ['strawNest', 5, 6, 0],
  ['strawNest', 8, 5, 0],
  ['strawNest', 7, 7, 0],
  ['strawNest', 9, 8, 0],
  ['strawNest', 3, 8, 0],
  ['strawNest', 6, 10, 0],
  ['sofa', 0, 9, 0],
  ['plant', 10, 10, 0],
  ['brazier', 10, 5, 0],
  ['lamp', 3, 10, 0],

  // Walls
  ['castleWindow', 6, 0, 1],
  ['pennants', 8, 0, 1],
  ['castleWindow', 1, 4, 1],
  ['bunting', 0, 8, 0],
];

const WAND_SHOP_FURNITURE: Placement[] = [
  // Where the wands come from, with some to look at in between
  ['candleStand', 0, 0, 0],
  ['wandRack', 1, 0, 1],
  ['starJar', 3, 0, 1],
  ['wandRack', 5, 0, 1],
  ['wandTree', 6, 0, 0],
  ['wandRack', 7, 0, 1],
  ['crystalRock', 9, 0, 1],
  ['candleStand', 10, 0, 0],
  ['wandRack', 0, 2, 0],
  ['wandRack', 0, 3, 0],

  // Things to try a wand on
  ['starRug', 2, 3, 0],
  ['table', 8, 3, 0],
  ['chair', 8, 2, 1],
  ['chair', 9, 3, 2],
  ['crystalBall', 10, 5, 0],
  ['armchair', 2, 2, 1],
  ['sofa', 0, 7, 0],
  ['teddy', 0, 9, 0],
  ['armchair', 4, 8, 2],
  ['plant', 0, 10, 0],
  ['candleStand', 5, 10, 0],
  ['candleStand', 6, 5, 0],
  ['candleStand', 2, 10, 0],

  // Walls
  ['castleWindow', 0, 6, 0],
  ['pennants', 0, 8, 0],
  ['castleWindow', 3, 0, 1],
  ['castleWindow', 8.5, 0, 1],
];

const TRACK_LEFT = 4;
const TRACK_RIGHT = 51;
const TRACK_LANES = [3, 4, 5];

/** At the same distance from both ends, because runs go both ways. */
const HURDLE_COLUMNS = [10, 17, 24, 31, 38, 45];

function createLane(y: number): Placement[] {
  const pieces = Array.from({ length: (TRACK_RIGHT - TRACK_LEFT - 1) / 2 }, (_value, i): Placement => [
    'runningTrack',
    TRACK_LEFT + 1 + i * 2,
    y,
    0,
  ]);

  return [
    ['finishLine', TRACK_LEFT, y, 0],
    ...pieces,
    ['finishLine', TRACK_RIGHT, y, 0],
    ...HURDLE_COLUMNS.map((x): Placement => ['hurdle', x, y, 0]),
  ];
}

const SPORTS_GROUNDS_FURNITURE: Placement[] = [
  ...TRACK_LANES.flatMap(createLane),

  ['sportsGate', 0, 5, 0],

  // One at each end, so that nobody has to walk back. They are too tall to stand right in front of the track.
  ['travelTube', 3, 7, 0],
  ['travelTube', 53, 8, 0],

  // The same along the whole back: a stand, trees and a light
  ...[6, 15, 24, 33, 42].flatMap((x): Placement[] => [
    ['bleachers', x, 0, 1],
    ['tree', x + 3, 0, 0],
    ['floodlight', x + 5, 0, 1],
    ['pine', x + 6, 0, 0],
    ['pine', x + 7, 0, 0],
  ]),

  // Both ends
  ['tree', 0, 0, 0],
  ['floodlight', 2, 0, 1],
  ['waterCooler', 4, 0, 1],
  ['gymBench', 0, 2, 0],
  ['waterCooler', 51, 0, 1],
  ['gymBench', 52, 0, 1],
  ['pine', 55, 0, 0],
  ['floodlight', 55, 2, 0],

  ...[4, 51].flatMap((x): Placement[] => [
    ['trafficCone', x, 2, 0],
    ['trafficCone', x, 6, 0],
  ]),
  ...[13, 27, 41].map((x): Placement => ['flowerPots', x, 8, 0]),
  ...Array.from({ length: 51 }, (_value, i): Placement => ['hedge', i + 5, 9, 1]),
];

const PIRATE_COVE_FURNITURE: Placement[] = [
  // Jetty
  ['mooring', 19, 18, 0],
  ['rowingBoat', 20, 18, 0],
  ['shovelBarrel', 16, 14, 0],
  ['shipLantern', 16, 18, 0],

  // The ship on the beach, with what the pirates took out of it
  ['beachedShip', 13, 3, 0],
  ['anchor', 23, 5, 0],
  ['treasureChest', 22, 7, 0],
  ['barrelTable', 19, 9, 0],
  ['barrelStool', 18, 9, 0],
  ['barrelStool', 20, 9, 2],
  ['parrotPerch', 13, 8, 0],

  // Around the fire
  ['campfire', 11, 19, 0],
  ['driftwoodSeat', 9, 18, 0],
  ['driftwoodSeat', 11, 17, 1],
  ['driftwoodSeat', 13, 19, 2],

  // Juice bar: the player works behind it or in front, and customers sit close by
  ['juiceHut', 25, 5, 1],
  ['strawberryCrate', 25, 8, 1],
  ['pineappleCrate', 26, 8, 1],
  ['blueberryCrate', 27, 8, 1],
  ['blender', 28, 8, 1],
  ['barrelStool', 25, 9, 3],
  ['barrelStool', 28, 9, 3],
  ['barrelTable', 25, 11, 0],
  ['barrelStool', 24, 11, 0],
  ['barrelStool', 26, 11, 2],

  // The quiet end of the beach, with the rafts for the race
  ['raft', 28, 13, 0],
  ['raft', 31, 13, 0],
  ['hammock', 22, 12, 0],
  ['telescope', 34, 12, 0],
  ['sandcastle', 13, 22, 0],

  // Turtle beach
  ['bigTurtle', 8, 21, 0],
  ...placeAll('turtleNest', [
    [13, 17],
    [4, 15],
    [19, 12],
    [15, 21],
  ]),

  ...placeAll('coconutPalm', [
    [5, 7],
    [8, 4],
    [9, 8],
    [4, 12],
    [8, 12],
    [22, 3],
    [32, 9],
  ]),
  ...placeAll('bush', [
    [8, 10],
    [12, 11],
    [6, 14],
    [7, 10],
  ]),
  ...placeAll('boulder', [
    [10, 4],
    [4, 10],
    [32, 8],
    [4, 18],
  ]),
  ...placeAll('seashells', [
    [5, 19],
    [11, 22],
    [14, 23],
    [22, 11],
    [30, 12],
    [17, 13],
  ]),
  ...placeAll('seaRocks', [
    [28, 17],
    [32, 18],
    [19, 23],
    [2, 23],
    [33, 4],
    [3, 3],
  ]),
];

/** The rooms that everyone can visit and play in, but that players can't change. */
export const PUBLIC_ROOMS: PublicRoom[] = [
  {
    id: 'grounds',
    name: 'The Club Grounds',
    icon: 'tree',
    building: null,
    room: grounds,
    smallTalk: 'grounds',
    furniture: GROUNDS_FURNITURE,
  },
  {
    id: 'clubhouse',
    name: 'The Clubhouse',
    icon: 'coffee',
    building: 'clubhouse',
    room: clubhouse,
    smallTalk: 'general',
    furniture: CLUBHOUSE_FURNITURE,
  },
  {
    id: 'greenhouse',
    name: 'The Greenhouse',
    icon: 'flower',
    building: 'glasshouse',
    room: greenhouse,
    smallTalk: 'greenhouse',
    furniture: GREENHOUSE_FURNITURE,
  },
  {
    id: 'gym',
    name: 'The Gym',
    icon: 'basketball',
    building: 'gymHall',
    room: gym,
    smallTalk: 'gym',
    furniture: GYM_FURNITURE,
  },
  {
    id: 'shelter',
    name: 'The Animal Shelter',
    icon: 'paw',
    building: 'animalHouse',
    room: shelter,
    smallTalk: 'shelter',
    furniture: SHELTER_FURNITURE,
  },
  {
    id: 'sportsGrounds',
    name: 'The Sports Grounds',
    icon: 'shoe',
    building: 'sportsGate',
    room: sportsGrounds,
    smallTalk: 'sportsGrounds',
    furniture: SPORTS_GROUNDS_FURNITURE,
  },
  {
    id: 'castle',
    name: 'The Castle',
    icon: 'castle',
    building: 'castleGate',
    room: castle,
    smallTalk: 'castle',
    furniture: CASTLE_FURNITURE,
  },
  {
    id: 'castleHall',
    name: 'The Castle Hall',
    icon: 'candle',
    building: 'castleHall',
    room: castleHall,
    smallTalk: 'castleHall',
    furniture: CASTLE_HALL_FURNITURE,
  },
  {
    id: 'robeTower',
    name: 'The Robe Tower',
    icon: 'robe',
    building: 'crookedTower',
    room: robeTower,
    smallTalk: 'robeTower',
    furniture: ROBE_TOWER_FURNITURE,
  },
  {
    id: 'dragonNursery',
    name: 'The Dragon Nursery',
    icon: 'dragon',
    building: 'dragonHouse',
    room: dragonNursery,
    smallTalk: 'dragonNursery',
    furniture: DRAGON_NURSERY_FURNITURE,
  },
  {
    id: 'wandShop',
    name: 'The Wand Shop',
    icon: 'starWand',
    building: 'wandShop',
    room: wandShop,
    smallTalk: 'wandShop',
    furniture: WAND_SHOP_FURNITURE,
  },
  {
    id: 'pirateCove',
    name: 'The Pirate Cove',
    icon: 'palm',
    building: 'rowingBoat',
    room: pirateCove,
    smallTalk: 'pirateCove',
    furniture: PIRATE_COVE_FURNITURE,
  },
];

export function findPublicRoom(room: Room): PublicRoom | undefined {
  return PUBLIC_ROOMS.find((publicRoom) => publicRoom.room === room);
}

/** Puts all furniture of the public rooms in place. */
export function furnishPublicRooms(): void {
  const previousRoom = currentRoom;

  for (const { room, furniture } of PUBLIC_ROOMS) {
    room.furniture = [];
    switchRoom(room);
    furniture.forEach((placement) => addFurniture(...placement));
  }

  switchRoom(previousRoom);
}
