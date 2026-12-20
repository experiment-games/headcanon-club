import type { AnimalLook, Character, Furniture, Goal, Look, Point, Room, Seat, Vector } from '../types';
import { wear } from '../clothing/wardrobe';
import { createAnimation, updateAnimation } from './animation';
import { findPath, getFacing, isBelowBroom } from './pathfinding';
import { getPlaceData, type PlaceId } from './places';
import { getSeatTiles, switchRoom } from './room';
import { getFloorHeight } from './roomShapes';
import {
  castle,
  castleHall,
  clock,
  clubhouse,
  detectiveAgency,
  dragonNursery,
  greenhouse,
  grounds,
  gym,
  inventorsYard,
  musicStudio,
  nightCity,
  pirateCove,
  robeTower,
  robotKennel,
  room,
  shelter,
  sportsGrounds,
  tileMaps,
  wandShop,
  workshop,
} from './state';

const WAVE_SECONDS = 1.6;
const THROW_SECONDS = 0.5;
const CAST_SECONDS = 0.6;
/** How long it takes to hold out an arm, or to lower it. */
const REACH_SECONDS = 0.3;
const DIAGONAL_STEP_FACTOR = 1.3;
const FLYING_STEP_SECONDS = 0.18;
const SKATING_STEP_SECONDS = 0.19;
const FACING_COUNT = 8;

/** Adds someone to a room. Without one, that is the current room. */
export function addCharacter(properties: Partial<Character> & { name: string }, home = room): Character {
  const character: Character = {
    kind: 'avatar',
    x: 0,
    y: 0,
    nextTile: null,
    stepProgress: 0,
    stepDuration: 0.3,
    baseStepDuration: 0.3,
    runStepDuration: null,
    path: [],
    goal: null,
    facing: 0,
    seat: null,
    isFlying: false,
    isSkating: false,
    railHeight: null,
    gesture: null,
    gestureUntil: 0,
    heldProp: null,
    armReach: 0,
    animationTime: Math.random() * 10,
    animation: createAnimation(properties.facing ?? 0),
    thinkDelay: 2 + Math.random() * 4,
    ...properties,
  };
  home.characters.push(character);

  return character;
}

export function removeCharacter(character: Character): void {
  room.characters = room.characters.filter((other) => other !== character);
}

/** Finds someone in the current room. The player can have the same name as a guest, so it never finds them. */
export function findGuest(name: string): Character | undefined {
  return room.characters.find((character) => !character.isPlayer && character.name === name);
}

/** Adds someone who always stays in a public room. The file of that room has the place where they start. */
function addGuest(properties: Partial<Character> & { name: string }, home: Room): Character {
  const start = getPlaceData(home.shape.id as PlaceId).guests.find(([name]) => name === properties.name);

  if (!start) {
    throw new Error(`${properties.name} has no place in ${home.shape.name}`);
  }

  const [, x, y, facing] = start;

  return addCharacter({ ...properties, x, y, facing }, home);
}

// The player starts on the grounds. They have no name until they choose one.
export const player = addCharacter({
  name: '',
  ...grounds.shape.door,
  isPlayer: true,
  look: {
    body: 0,
    skin: '#e8b48c',
    hair: '#3b2a1f',
    style: 0,
    clothes: wear({ tshirt: '#3f7fe0', trousers: '#2a2740', trainers: '#3a3658' }),
  },
}) as Character & { look: Look };

/** Welcomes the player at the gate. */
export const poppy = addGuest(
  {
    name: 'Poppy',
    look: {
      body: 3,
      skin: '#c98d63',
      hair: '#7a3f2a',
      style: 3,
      clothes: wear({ flowerWreath: '#f08bb8', tshirt: '#ffc94d', trousers: '#2f376b' }),
    },
  },
  grounds,
);

addGuest(
  {
    name: 'Otis',
    look: {
      body: 1,
      skin: '#6b4430',
      hair: '#d9d4e8',
      style: 0,
      clothes: wear({ glasses: '#2a2740', tshirt: '#5c8fd6', trousers: '#4a3b6b' }),
    },
  },
  grounds,
);

addGuest(
  {
    name: 'Marlow',
    look: {
      body: 0,
      skin: '#f6d7c0',
      hair: '#c9622f',
      style: 2,
      clothes: wear({ hoodie: '#6cc873', trousers: '#2a2740' }),
    },
  },
  grounds,
);

addGuest(
  {
    name: 'Suki',
    look: {
      body: 2,
      skin: '#e8b48c',
      hair: '#2b2238',
      style: 1,
      clothes: wear({ headphones: '#4fd1b8', longSleeves: '#f08bb8', trousers: '#2f376b' }),
    },
  },
  grounds,
);

addGuest(
  {
    name: 'Theo',
    look: {
      body: 1,
      skin: '#8a5a3c',
      hair: '#3b2a1f',
      style: 4,
      clothes: wear({ stripedShirt: '#ff7a6b', trousers: '#4a3b6b' }),
    },
  },
  grounds,
);

export const mika = addGuest(
  {
    name: 'Mika',
    look: {
      body: 2,
      skin: '#f6d7c0',
      hair: '#2b2238',
      style: 1,
      clothes: wear({ scarf: '#ffc94d', tshirt: '#ff7a6b', skirt: '#2f376b' }),
    },
  },
  clubhouse,
);

addGuest(
  {
    name: 'Juno',
    look: {
      body: 3,
      skin: '#8a5a3c',
      hair: '#f4d35e',
      style: 4,
      clothes: wear({ butterflyWings: '#7b6cf6', tshirt: '#4fd1b8', tutu: '#4a3b6b' }),
    },
  },
  clubhouse,
);

export const bram = addGuest(
  {
    name: 'Bram',
    role: 'bartender',
    look: {
      body: 0,
      skin: '#e8b48c',
      hair: '#b5522f',
      style: 0,
      clothes: wear({ cap: '#3f7fe0', tshirt: '#f6efe2', patchwork: '#2a2740' }),
    },
  },
  clubhouse,
);

addGuest(
  {
    name: 'Sol',
    look: {
      body: 0,
      skin: '#c98d63',
      hair: '#3fb8d9',
      style: 2,
      clothes: wear({ sunglasses: '#2a2740', tshirt: '#ffc94d', trousers: '#4a3b6b' }),
    },
  },
  clubhouse,
);

addGuest(
  {
    name: 'Odile',
    look: {
      body: 2,
      skin: '#f6d7c0',
      hair: '#d94f8a',
      style: 3,
      clothes: wear({ wizardHat: '#4a3b6b', tshirt: '#7b6cf6', trousers: '#2a2740' }),
    },
  },
  clubhouse,
);

addGuest({ kind: 'vacuum', name: 'Dusty', baseStepDuration: 0.7, thinkDelay: 1 }, clubhouse);

addGuest(
  {
    name: 'Fern',
    look: {
      body: 3,
      skin: '#8a5a3c',
      hair: '#2b2238',
      style: 3,
      clothes: wear({ sunHat: '#f6efe2', tshirt: '#6cc873', dungarees: '#4a3b6b', boots: '#4fa565' }),
    },
  },
  greenhouse,
);

addGuest(
  {
    name: 'Basil',
    look: {
      body: 1,
      skin: '#e8b48c',
      hair: '#d9d4e8',
      style: 0,
      clothes: wear({ tshirt: '#ffc94d', dungarees: '#2f376b' }),
    },
  },
  greenhouse,
);

addGuest(
  {
    name: 'Ace',
    look: {
      body: 0,
      skin: '#c98d63',
      hair: '#2b2238',
      style: 2,
      clothes: wear({ headband: '#f6efe2', tshirt: '#ff7a6b', shorts: '#2a2740', trainers: '#ee5a5a' }),
    },
  },
  gym,
);

addGuest(
  {
    name: 'Pippa',
    look: {
      body: 2,
      skin: '#f6d7c0',
      hair: '#c9622f',
      style: 4,
      clothes: wear({ rainbowJumper: '#5c8fd6', shorts: '#2f376b', trainers: '#3f7fe0' }),
    },
  },
  gym,
);

addGuest(
  {
    name: 'Robin',
    look: {
      body: 1,
      skin: '#f6d7c0',
      hair: '#3b2a1f',
      style: 1,
      clothes: wear({ longSleeves: '#5fb8a8', trousers: '#2f376b', trainers: '#f6efe2' }),
    },
  },
  shelter,
);

addGuest(
  {
    name: 'Wren',
    look: {
      body: 3,
      skin: '#6b4430',
      hair: '#2b2238',
      style: 4,
      clothes: wear({ catEars: '#2b2238', tshirt: '#f08bb8', skirt: '#4a3b6b' }),
    },
  },
  shelter,
);

addGuest(
  {
    name: 'Dash',
    role: 'runner',
    look: {
      body: 2,
      skin: '#8a5a3c',
      hair: '#2b2238',
      style: 2,
      clothes: wear({ dinosaurHoodie: '#ffc94d', trousers: '#2f376b', trainers: '#2a2740' }),
    },
  },
  sportsGrounds,
);

addGuest(
  {
    name: 'Nova',
    role: 'runner',
    look: {
      body: 3,
      skin: '#f6d7c0',
      hair: '#7b6cf6',
      style: 1,
      clothes: wear({ cape: '#e2559a', starJumper: '#4fd1b8', trousers: '#2a2740', lightUpShoes: '#7b6cf6' }),
    },
  },
  sportsGrounds,
);

addGuest(
  {
    name: 'Kit',
    look: {
      body: 0,
      skin: '#c98d63',
      hair: '#c9622f',
      style: 0,
      clothes: wear({ backpack: '#ee5a5a', jacket: '#5c8fd6', trousers: '#4a3b6b', boots: '#6b4a2f' }),
    },
  },
  sportsGrounds,
);

addGuest(
  {
    name: 'Lumi',
    look: {
      body: 1,
      skin: '#6b4430',
      hair: '#f08bb8',
      style: 3,
      clothes: wear({ spaceSuit: '#fffdf6', trousers: '#2f376b' }),
    },
  },
  sportsGrounds,
);

addGuest(
  {
    name: 'Quill',
    look: {
      body: 0,
      skin: '#8a5a3c',
      hair: '#d9d4e8',
      style: 2,
      clothes: wear({ glasses: '#2a2740', wizardHat: '#2f376b', robe: ['#2f376b', '#ffc94d'] }),
    },
  },
  castleHall,
);

addGuest(
  {
    name: 'Hazel',
    look: {
      body: 3,
      skin: '#f6d7c0',
      hair: '#c9622f',
      style: 3,
      clothes: wear({ robe: ['#1f5c57', '#ff7a6b'], boots: '#6b4a2f' }),
    },
  },
  castleHall,
);

addGuest(
  {
    name: 'Tuck',
    look: {
      body: 1,
      skin: '#c98d63',
      hair: '#2b2238',
      style: 4,
      clothes: wear({ catEars: '#2a2740', cape: '#7b6cf6', longSleeves: '#e2559a', trousers: '#2a2740' }),
    },
  },
  castleHall,
);

/** Who is at the castle, besides the guests in its hall. */
const CASTLE_GUESTS: { name: string; home: Room; look: Look; isFlying?: true }[] = [
  {
    name: 'Bramble',
    home: castle,
    look: {
      body: 1,
      skin: '#6b4430',
      hair: '#d9d4e8',
      style: 1,
      clothes: wear({ sunHat: '#f6efe2', robe: ['#6b4a2f', '#6cc873'], boots: '#1f5c57' }),
    },
  },
  {
    name: 'Piper',
    home: castle,
    isFlying: true,
    look: {
      body: 2,
      skin: '#e8b48c',
      hair: '#f4d35e',
      style: 3,
      clothes: wear({ scarf: '#ee5a5a', wizardHat: '#2a2740', robe: ['#2a2740', '#ee5a5a'] }),
    },
  },
  {
    name: 'Flint',
    home: castle,
    look: {
      body: 0,
      skin: '#c98d63',
      hair: '#3b2a1f',
      style: 4,
      clothes: wear({ jacket: '#1f5c57', trousers: '#2a2740', boots: '#6b4a2f' }),
    },
  },
  {
    name: 'Velvet',
    home: robeTower,
    look: {
      body: 3,
      skin: '#8a5a3c',
      hair: '#e2559a',
      style: 3,
      clothes: wear({ glasses: '#2a2740', robe: ['#4a3b6b', '#e2559a'] }),
    },
  },
  {
    name: 'Thimble',
    home: robeTower,
    look: {
      body: 1,
      skin: '#f6d7c0',
      hair: '#7a3f2a',
      style: 2,
      clothes: wear({ robe: ['#f6efe2', '#3f7fe0'], lightUpShoes: '#3f7fe0' }),
    },
  },
  {
    name: 'Maple',
    home: dragonNursery,
    look: {
      body: 2,
      skin: '#c98d63',
      hair: '#c9622f',
      style: 4,
      clothes: wear({ robe: ['#ff7a6b', '#f6efe2'], boots: '#6b4a2f' }),
    },
  },
  {
    name: 'Sage',
    home: dragonNursery,
    look: {
      body: 0,
      skin: '#6b4430',
      hair: '#2b2238',
      style: 2,
      clothes: wear({ dinosaurHoodie: '#6cc873', dungarees: '#2f376b', boots: '#1f5c57' }),
    },
  },
  {
    name: 'Juniper',
    home: wandShop,
    look: {
      body: 1,
      skin: '#8a5a3c',
      hair: '#2b2238',
      style: 3,
      clothes: wear({ flowerWreath: '#ffc94d', robe: ['#1f5c57', '#ffc94d'] }),
    },
  },
  {
    name: 'Wick',
    home: wandShop,
    look: {
      body: 3,
      skin: '#f6d7c0',
      hair: '#c9622f',
      style: 1,
      clothes: wear({ glasses: '#2a2740', jacket: '#e2559a', trousers: '#2f376b', boots: '#6b4a2f' }),
    },
  },
];

for (const { home, ...guest } of CASTLE_GUESTS) {
  addGuest(guest, home);
}

const COVE_GUESTS: { name: string; look: Look }[] = [
  {
    name: 'Barnacle',
    look: {
      body: 1,
      skin: '#8a5a3c',
      hair: '#d9d4e8',
      style: 1,
      clothes: wear({
        pirateHat: '#6b4a2f',
        captainCoat: ['#2f376b', '#ffc94d'],
        trousers: '#2a2740',
        seaBoots: '#2a2740',
        shoulderParrot: '#6cc873',
      }),
    },
  },
  {
    name: 'Coral',
    look: {
      body: 2,
      skin: '#f6d7c0',
      hair: '#c9622f',
      style: 3,
      clothes: wear({
        bandana: '#ee5a5a',
        eyePatch: '#2a2740',
        stripedShirt: '#2f376b',
        sashTrousers: '#f6efe2',
        seaBoots: '#6b4a2f',
      }),
    },
  },
  {
    name: 'Squid',
    look: {
      body: 0,
      skin: '#c98d63',
      hair: '#2b2238',
      style: 4,
      clothes: wear({ twoEyePatches: '#2a2740', tshirt: '#4fd1b8', sashTrousers: '#4a3b6b', trainers: '#ee5a5a' }),
    },
  },
];

/** The pirates of the cove, also while they are out with the boat. The last two race on the rafts. */
export const coveGuests = COVE_GUESTS.map((guest) => addGuest(guest, pirateCove));

/** Who is in the night city, and in its buildings. */
const CITY_GUESTS: { name: string; home: Room; look: Look; isSkating?: true }[] = [
  {
    name: 'Rocket',
    home: nightCity,
    isSkating: true,
    look: {
      body: 3,
      skin: '#8a5a3c',
      hair: '#5ec8ff',
      style: 1,
      clothes: wear({ visor: '#4fd1b8', neonJacket: ['#4a3b6b', '#e2559a'], shorts: '#2a2740', highTops: '#f6efe2' }),
    },
  },
  {
    name: 'Zigzag',
    home: nightCity,
    isSkating: true,
    look: {
      body: 0,
      skin: '#f6d7c0',
      hair: '#2b2238',
      style: 2,
      clothes: wear({ beanie: '#ffc94d', hoodie: '#4a3b6b', trousers: '#2a2740', trainers: '#ee5a5a' }),
    },
  },
  {
    name: 'Echo',
    home: nightCity,
    look: {
      body: 2,
      skin: '#c98d63',
      hair: '#f08bb8',
      style: 3,
      clothes: wear({ headphones: '#5fb8a8', jacket: '#2f376b', skirt: '#e2559a', boots: '#2a2740' }),
    },
  },
  {
    name: 'Miso',
    home: nightCity,
    look: {
      body: 1,
      skin: '#e8b48c',
      hair: '#2b2238',
      style: 0,
      clothes: wear({ catMask: '#f6efe2', dragonJacket: ['#2f376b', '#ee5a5a'], trousers: '#2a2740' }),
    },
  },
  {
    name: 'Hunch',
    home: detectiveAgency,
    look: {
      body: 1,
      skin: '#c98d63',
      hair: '#3b2a1f',
      style: 4,
      clothes: wear({ brimmedHat: '#8d96b3', longCoat: ['#8d96b3', '#2f376b'], roundGlasses: '#ffc94d' }),
    },
  },
  {
    name: 'Riddles',
    home: detectiveAgency,
    look: {
      body: 2,
      skin: '#5c3a28',
      hair: '#2b2238',
      style: 1,
      clothes: wear({ glasses: '#ee5a5a', longCoat: ['#1f5c57', '#ffc94d'], boots: '#6b4a2f' }),
    },
  },
  {
    name: 'Tempo',
    home: musicStudio,
    look: {
      body: 0,
      skin: '#8a5a3c',
      hair: '#2b2238',
      style: 2,
      clothes: wear({ studioHeadphones: '#e2559a', neonJacket: ['#2a2740', '#4fd1b8'], trousers: '#3a3658' }),
    },
  },
  {
    name: 'Vinyl',
    home: musicStudio,
    look: {
      body: 3,
      skin: '#f6d7c0',
      hair: '#3fb8d9',
      style: 3,
      clothes: wear({ starKeyboard: '#ffc94d', rainbowJumper: '#5c8fd6', shorts: '#2a2740', highTops: '#7b6cf6' }),
    },
  },
];

for (const { home, ...guest } of CITY_GUESTS) {
  addGuest(guest, home);
}

const INVENTORS: typeof CITY_GUESTS = [
  {
    name: 'Rivet',
    home: inventorsYard,
    look: {
      body: 2,
      skin: '#8a5a3c',
      hair: '#c9622f',
      style: 3,
      clothes: wear({
        goggles: '#ffc94d',
        tshirt: '#f6efe2',
        dungarees: '#3f7fe0',
        toolBelt: '#6b4a2f',
        boots: '#6b4a2f',
      }),
    },
  },
  {
    name: 'Socket',
    home: inventorsYard,
    look: {
      body: 0,
      skin: '#f6d7c0',
      hair: '#2b2238',
      style: 4,
      clothes: wear({ propellerHat: '#4fd1b8', stripedShirt: '#ee5a5a', trousers: '#6b4a2f', trainers: '#f6efe2' }),
    },
  },
  {
    name: 'Doodle',
    home: inventorsYard,
    look: {
      body: 3,
      skin: '#c98d63',
      hair: '#f4d35e',
      style: 1,
      clothes: wear({ roundGlasses: '#2a2740', jacket: '#1f5c57', trousers: '#2a2740', boots: '#6b4a2f' }),
    },
  },
  {
    name: 'Flywheel',
    home: inventorsYard,
    look: {
      body: 1,
      skin: '#5c3a28',
      hair: '#d9d4e8',
      style: 2,
      clothes: wear({ goggles: '#4fd1b8', longSleeves: '#ffc94d', trousers: '#2f376b', mechanicalWings: '#ffc94d' }),
    },
  },
  {
    name: 'Gasket',
    home: workshop,
    look: {
      body: 1,
      skin: '#e8b48c',
      hair: '#8d96b3',
      style: 0,
      clothes: wear({ moustache: '#8d96b3', tshirt: '#2f376b', dungarees: '#6b4a2f', toolBelt: '#6b4a2f' }),
    },
  },
  {
    name: 'Cobalt',
    home: workshop,
    look: {
      body: 2,
      skin: '#6b4430',
      hair: '#3fb8d9',
      style: 1,
      clothes: wear({ goggles: '#3f7fe0', hoodie: '#f6efe2', trousers: '#2a2740', highTops: '#3f7fe0' }),
    },
  },
  {
    name: 'Whirr',
    home: robotKennel,
    look: {
      body: 3,
      skin: '#f6d7c0',
      hair: '#f08bb8',
      style: 3,
      clothes: wear({ propellerHat: '#ffc94d', longSleeves: '#4fd1b8', skirt: '#2f376b', boots: '#6b4a2f' }),
    },
  },
  {
    name: 'Toggle',
    home: robotKennel,
    look: {
      body: 0,
      skin: '#8a5a3c',
      hair: '#2b2238',
      style: 2,
      clothes: wear({ goggles: '#ee5a5a', stripedShirt: '#ffc94d', dungarees: '#2f376b', trainers: '#f6efe2' }),
    },
  },
];

for (const { home, ...guest } of INVENTORS) {
  addGuest(guest, home);
}

/** All dragons have light horns and dark eyes. */
function dragon(scales: string, belly: string, wings: string): AnimalLook {
  return { species: 'dragon', fur: scales, light: belly, ears: '#fff3d9', eyes: '#2a2740', collar: wings };
}

const ANIMALS: { name: string; animal: AnimalLook }[] = [
  {
    name: 'Mochi',
    animal: { species: 'cat', fur: '#ee9a4a', light: '#fff3e0', ears: '#d97f33', eyes: '#2a2740', collar: '#4fa59b' },
  },
  {
    name: 'Pixel',
    animal: { species: 'cat', fur: '#4a4662', light: '#f1ecf7', ears: '#37334c', eyes: '#ffe06b', collar: '#f2637e' },
  },
  {
    name: 'Biscuit',
    animal: { species: 'dog', fur: '#dba869', light: '#fff3e0', ears: '#b07a42', eyes: '#2a2740', collar: '#e4503f' },
  },
  {
    name: 'Waffles',
    animal: { species: 'dog', fur: '#fbf3e6', light: '#ffffff', ears: '#7a4a30', eyes: '#2a2740', collar: '#4a86d8' },
  },
  {
    name: 'Clover',
    animal: {
      species: 'rabbit',
      fur: '#f4f0f7',
      light: '#ffffff',
      ears: '#e3dcea',
      eyes: '#2a2740',
      collar: '#8f6fe0',
    },
  },
  {
    name: 'Pebble',
    animal: {
      species: 'rabbit',
      fur: '#9c95a8',
      light: '#ded9e6',
      ears: '#857e93',
      eyes: '#2a2740',
      collar: '#ffc94d',
    },
  },
];

const DRAGONS: typeof ANIMALS = [
  {
    name: 'Ember',
    animal: dragon('#e4604f', '#ffd9a8', '#ffc94d'),
  },
  {
    name: 'Pickle',
    animal: dragon('#6dbb5a', '#f4efb8', '#e08a3c'),
  },
  {
    name: 'Fizz',
    animal: dragon('#5b9fe0', '#d9f1ff', '#b58ad0'),
  },
  {
    name: 'Toast',
    animal: dragon('#d99a52', '#fff0d0', '#4fa59b'),
  },
  {
    name: 'Marble',
    animal: dragon('#a78fd6', '#f3e6ff', '#f08bb8'),
  },
];

function robot(paint: string, plates: string, eyes: string, arms: string): AnimalLook {
  return { species: 'robot', fur: paint, light: plates, ears: plates, eyes, collar: arms };
}

/** Young cousins of Dusty. */
const ROBOTS: typeof ANIMALS = [
  {
    name: 'Sprocket',
    animal: robot('#e4604f', '#f8ecd2', '#ffe27a', '#ffc94d'),
  },
  {
    name: 'Bolt',
    animal: robot('#4fa59b', '#f8ecd2', '#9ff0ff', '#ee8a3c'),
  },
  {
    name: 'Widget',
    animal: robot('#f2b84b', '#8d96b3', '#b9ffcf', '#e4503f'),
  },
  {
    name: 'Pocket',
    animal: robot('#8f7fd6', '#f3e6ff', '#ffd0ec', '#4fd1b8'),
  },
  {
    name: 'Noodle',
    animal: robot('#f4f0f7', '#a3abc4', '#9ff0ff', '#f08bb8'),
  },
];

for (const [home, animals] of [
  [shelter, ANIMALS],
  [dragonNursery, DRAGONS],
  [robotKennel, ROBOTS],
] as const) {
  for (const animal of animals) {
    addGuest({ ...animal, kind: 'animal', baseStepDuration: 0.34 }, home);
  }
}

/** How high someone reaches above the floor, in pixels. */
export function getHeight({ kind, seat }: Character): number {
  switch (kind) {
    case 'vacuum':
      return 14;
    case 'animal':
      return 27;
    default:
      return seat ? 40 : 46;
  }
}

/** Whether a character has nowhere to go. */
export function isStandingStill({ nextTile, path, goal }: Character): boolean {
  return !nextTile && !path.length && !goal;
}

/** Position in tiles, part of the way through a step if walking. */
export function getPosition({ x, y, nextTile, stepProgress }: Character): Vector {
  if (!nextTile) {
    return [x, y];
  }

  return [x + (nextTile.x - x) * stepProgress, y + (nextTile.y - y) * stepProgress];
}

/** How high the floor under a character is, in pixels. It changes evenly from the middle of one tile to that of the next. */
export function getFloorUnder({ x, y, nextTile, stepProgress }: Character): number {
  const height = getFloorHeight(room.shape, x + 0.5, y + 0.5);

  return nextTile
    ? height + (getFloorHeight(room.shape, nextTile.x + 0.5, nextTile.y + 0.5) - height) * stepProgress
    : height;
}

function releaseSeat({ furniture, index }: Seat): void {
  furniture.occupants[index] = null;
}

function standUp(character: Character): void {
  if (character.seat) {
    releaseSeat(character.seat);
    character.seat = null;
  }
}

/** Stops someone right where they are, and gives up any seat that they have or are heading for. */
export function stopMoving(character: Character): void {
  standUp(character);

  if (character.goal?.seat) {
    releaseSeat(character.goal.seat);
  }

  Object.assign(character, {
    path: [],
    goal: null,
    nextTile: null,
    stepProgress: 0,
    gesture: null,
    railHeight: null,
  });
}

export function walkTo(character: Character, x: number, y: number, goal: Goal | null = null): boolean {
  const path = findPath(character.nextTile ?? character, { x, y }, goal?.seat !== undefined, character.isFlying);

  if (!path) {
    return false;
  }

  standUp(character);

  // Someone on their way to a seat has claimed it already.
  if (character.goal?.seat) {
    releaseSeat(character.goal.seat);
  }

  character.path = path;
  character.goal = goal;
  character.gesture = null;

  return true;
}

/** Walks to the nearest free seat of this piece. Returns false if there is none that can be reached. */
export function sitOn(character: Character, furniture: Furniture): boolean {
  const seatTiles = getSeatTiles(furniture);
  let nearestIndex = -1;
  let nearestDistance = Infinity;

  seatTiles.forEach((tile, i) => {
    const distance = Math.hypot(tile.x - character.x, tile.y - character.y);

    if (!furniture.occupants[i] && distance < nearestDistance) {
      nearestDistance = distance;
      nearestIndex = i;
    }
  });

  if (nearestIndex < 0) {
    return false;
  }

  const { x, y } = seatTiles[nearestIndex];

  if (!walkTo(character, x, y, { seat: { furniture, index: nearestIndex } })) {
    return false;
  }

  furniture.occupants[nearestIndex] = character;

  return true;
}

function getStepDuration({ baseStepDuration, runStepDuration, isFlying, isSkating }: Character): number {
  if (isFlying) {
    return FLYING_STEP_SECONDS;
  }

  return runStepDuration ?? (isSkating ? SKATING_STEP_SECONDS : baseStepDuration);
}

function startNextStep(character: Character): void {
  const tile = character.path[0];
  const seat = character.goal?.seat;
  const obstacle = tileMaps.solid[tile.y][tile.x];
  const isGoalSeat = character.path.length === 1 && obstacle === seat?.furniture;

  const isOverObstacle = character.isFlying && obstacle !== null && isBelowBroom(obstacle);

  // Something was put in the way, so give up.
  if (obstacle && !isGoalSeat && !isOverObstacle) {
    character.path = [];
    character.goal = null;

    if (seat) {
      releaseSeat(seat);
    }

    return;
  }

  const isDiagonal = tile.x !== character.x && tile.y !== character.y;
  character.path.shift();
  character.nextTile = tile;
  character.facing = getFacing(tile.x - character.x, tile.y - character.y);
  character.stepDuration = getStepDuration(character) * (isDiagonal ? DIAGONAL_STEP_FACTOR : 1);
}

/** Jumps to a tile that is further away, over anything in between. This can start halfway a step. */
export function leapTo(character: Character, tile: Point): void {
  const [x, y] = getPosition(character);
  const distance = Math.hypot(tile.x - x, tile.y - y);
  character.facing = getFacing(Math.sign(tile.x - x), Math.sign(tile.y - y));
  Object.assign(character, { x, y, path: [], nextTile: tile, stepProgress: 0 });
  character.stepDuration = getStepDuration(character) * distance;
}

/** Takes the last step into something from the tile in front of it, such as a teleporter or a boat. Nobody can walk through it. */
export function stepInto(character: Character, { x, y }: Point, onArrive: () => void): void {
  leapTo(character, { x, y });
  character.goal = { onArrive };
}

function arrive(character: Character, { seat, onArrive }: Goal): void {
  character.goal = null;

  if (seat && room.furniture.includes(seat.furniture)) {
    character.seat = seat;
    character.facing = seat.furniture.rotation * 2;

    if (character.gesture === 'dance') {
      character.gesture = null;
    }
  }

  onArrive?.();
}

function updateArmReach(character: Character, seconds: number): void {
  const change = (character.heldProp ? seconds : -seconds) / REACH_SECONDS;
  character.armReach = Math.max(0, Math.min(1, character.armReach + change));
}

/** Moves a character forward in time. */
export function updateCharacter(character: Character, seconds: number): void {
  character.animationTime += seconds;
  updateArmReach(character, seconds);

  if (character.nextTile) {
    character.stepProgress += seconds / character.stepDuration;

    if (character.stepProgress >= 1) {
      character.x = character.nextTile.x;
      character.y = character.nextTile.y;
      character.nextTile = null;
      character.stepProgress = 0;
      character.railHeight = null;
    }
  }

  if (!character.nextTile && character.path.length) {
    startNextStep(character);
  }

  if (!character.nextTile && !character.path.length && character.goal) {
    arrive(character, character.goal);
  }

  if (character.gesture && character.gesture !== 'dance' && clock.now > character.gestureUntil) {
    character.gesture = null;
  }

  updateAnimation(character, seconds);
}

export function wave(character: Character): void {
  character.gesture = 'wave';
  character.gestureUntil = clock.now + WAVE_SECONDS;
  character.animationTime = 0;
}

/** Raises both arms for a moment, to throw something or to cheer. */
export function raiseArms(character: Character, seconds = THROW_SECONDS): void {
  character.gesture = 'throw';
  character.gestureUntil = clock.now + seconds;
}

/** Turns someone to a point, unless they are walking or in a seat. */
function turnTo(character: Character, { x, y }: Point): void {
  if (!character.seat && !character.nextTile && (x !== character.x || y !== character.y)) {
    const angle = Math.atan2(y - character.y, x - character.x);
    character.facing = (Math.round(angle / (Math.PI / 4)) + FACING_COUNT) % FACING_COUNT;
  }
}

/** Points a wand at something for a moment. */
export function pointWandAt(character: Character, target: Point): void {
  turnTo(character, target);
  character.gesture = 'cast';
  character.gestureUntil = clock.now + CAST_SECONDS;
}

/** Starts or stops dancing. Does nothing in a seat. */
export function togglePlayerDance(): void {
  if (player.seat) {
    return;
  }

  player.gesture = player.gesture === 'dance' ? null : 'dance';
}

export function findNearestBot(): Character | null {
  let nearestBot: Character | null = null;
  let nearestDistance = Infinity;

  for (const character of room.characters) {
    const distance = Math.hypot(character.x - player.x, character.y - player.y);

    if (!character.isPlayer && character.kind === 'avatar' && distance < nearestDistance) {
      nearestDistance = distance;
      nearestBot = character;
    }
  }

  return nearestBot;
}

/** Puts someone on a tile right away. */
export function placeAt(character: Character, { x, y }: Point, facing = 0): void {
  stopMoving(character);
  Object.assign(character, { x, y, facing, runStepDuration: null, animation: createAnimation(facing) });
}

/** Takes the player to another room, and makes it the current one. Without a tile, they come in through the door. */
export function movePlayerTo(newRoom: Room, tile = newRoom.shape.door, facing = 0): void {
  stopMoving(player);
  removeCharacter(player);
  switchRoom(newRoom);
  player.isFlying &&= newRoom.shape.isOutdoors;
  placeAt(player, tile, facing);
  newRoom.characters.push(player);
}

/** Gets everyone off a piece that is about to move or go, and stops those heading for it. */
export function vacateFurniture(furniture: Furniture): void {
  for (const character of room.characters) {
    if (character.seat?.furniture === furniture) {
      character.seat = null;
    } else if (character.goal?.seat?.furniture === furniture) {
      character.goal = null;
      character.path = [];
    }
  }

  furniture.occupants = [];
}

/** Keeps seated characters in place after their seat has moved or turned. */
export function updateSeatedCharacters(furniture: Furniture): void {
  const seatTiles = getSeatTiles(furniture);

  furniture.occupants.forEach((character, i) => {
    if (character?.seat?.furniture === furniture) {
      character.x = seatTiles[i].x;
      character.y = seatTiles[i].y;
      character.facing = furniture.rotation * 2;
    }
  });
}
