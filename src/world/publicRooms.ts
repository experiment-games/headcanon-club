import type { BotLineKind } from '../chat/botLines';
import type { IconName } from '../drawing/icons';
import type { Room } from '../types';
import { addFurniture, switchRoom } from './room';
import { castle, clubhouse, greenhouse, grounds, gym, room as currentRoom, shelter, sportsGrounds } from './state';

type Placement = [type: string, x: number, y: number, rotation: number];

export interface PublicRoom {
  /** Ids are in saved games, so don't rename them. */
  id: string;
  name: string;
  icon: IconName;
  /** The item on the grounds that leads here. Null for the grounds themselves. */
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

/** Tall things stand at the back, because they hide what is behind them. */
const GROUNDS_FURNITURE: Placement[] = [
  ['clubhouse', 3, 3, 0],
  ['crookedTower', 2, 10, 0],
  ['animalHouse', 1, 13, 0],
  ['guesthouse', 1, 21, 0],
  ['glasshouse', 12, 1, 1],
  ['gymHall', 20, 1, 1],
  ['sportsGate', 29, 1, 1],

  // Square
  ['fountain', 16, 16, 0],
  ['gardenBench', 13, 18, 0],
  ['gardenBench', 18, 13, 1],
  ['gardenBench', 20, 17, 2],

  // Lake
  ['gardenBench', 24, 18, 1],
  ['fishingSpot', 26, 24, 0],

  // Gate
  ['busStop', 14, 30, 0],
  ['gardenBench', 13, 28, 0],

  ...placeAll('tree', [
    [1, 1],
    [0, 4],
    [0, 7],
    [4, 0],
    [7, 0],
    [9, 1],
    [17, 1],
    [26, 0],
    [1, 18],
    [1, 26],
    [8, 19],
    [8, 29],
    [23, 13],
    [27, 14],
    [31, 13],
  ]),
  ...placeAll('pine', [
    [0, 10],
    [0, 12],
    [1, 11],
    [0, 13],
    [0, 17],
    [0, 20],
    [0, 23],
    [4, 19],
    [4, 28],
    [10, 0],
    [11, 0],
    [12, 0],
    [17, 0],
    [19, 0],
    [19, 3],
    [25, 0],
    [28, 0],
    [33, 10],
    [25, 12],
    [30, 16],
  ]),
  ...placeAll('birch', [
    [10, 26],
    [28, 17],
    [32, 18],
  ]),
  ...placeAll('bush', [
    [11, 10],
    [22, 9],
    [6, 27],
    [27, 10],
    [12, 24],
    [33, 15],
  ]),
  ...placeAll('boulder', [
    [30, 20],
    [3, 30],
  ]),
  ...placeAll('reeds', [
    [32, 22],
    [20, 29],
    [19, 27],
  ]),
  ...placeAll('streetLamp', [
    [8, 4],
    [8, 9],
    [19, 8],
    [28, 5],
    [8, 14],
    [8, 22],
    [15, 11],
    [18, 22],
    [18, 30],
    [25, 24],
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
    [15, 32],
    [15, 33],
    [18, 32],
    [18, 33],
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

const CASTLE_FURNITURE: Placement[] = [
  // Library, along the back walls
  ['shelf', 4, 1, 0],
  ['candleStand', 4, 0, 0],
  ['shelf', 5, 0, 1],
  ['shelf', 6, 0, 1],
  ['shelf', 7, 0, 1],
  ['fireplace', 8, 0, 1],
  ['shelf', 10, 0, 1],
  ['shelf', 11, 0, 1],
  ['shelf', 12, 0, 1],
  ['plant', 13, 0, 0],
  ['candleStand', 15, 0, 0],
  ['armchair', 7, 2, 0],
  ['armchair', 10, 2, 2],
  ['shelf', 1, 3, 1],
  ['shelf', 2, 3, 1],
  ['candleStand', 0, 3, 0],

  // The middle of the hall
  ['starRug', 6, 5, 0],
  ['candleStand', 5, 4, 0],
  ['candleStand', 10, 4, 0],
  ['candleStand', 5, 9, 0],
  ['candleStand', 7, 11, 0],
  ['candleStand', 13, 10, 0],

  // Next to the door
  ['robeStand', 0, 8, 0],

  // Corners to sit in
  ['table', 3, 11, 0],
  ['chair', 2, 11, 0],
  ['chair', 4, 11, 2],
  ['candleStand', 0, 10, 0],
  ['table', 13, 6, 0],
  ['chair', 13, 5, 1],
  ['chair', 13, 7, 3],
  ['crystalBall', 14, 3, 0],
  ['sofa', 9, 11, 3],

  // Walls
  ['castleWindow', 0, 4.5, 0],
  ['pennants', 0, 9.5, 0],
  ['pennants', 4.5, 0, 1],
  ['castleWindow', 8, 0, 1],
  ['pennants', 10, 0, 1],
  ['castleWindow', 13.5, 0, 1],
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

  // One at each end, so that nobody has to walk back
  ['teleporter', 3, 7, 0],
  ['teleporter', 53, 6, 0],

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
    id: 'castle',
    name: 'The Castle',
    icon: 'castle',
    building: 'crookedTower',
    room: castle,
    smallTalk: 'castle',
    furniture: CASTLE_FURNITURE,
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
