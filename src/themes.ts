import { texts } from './languages/texts';
import type { IconName } from './drawing/icons';
import type { ThingId } from './things';
import type { PlaceId } from './world/places';

/** Something in the club that parents can leave out, with everything that belongs to it. */
export interface Theme {
  /** Choices are saved by id, so don't rename it. */
  id: string;
  name: string;
  description: string;
  icon: IconName;
  places: PlaceId[];
  /** Ids of activities. What can only be collected with them goes too. */
  activities: string[];
  /** Keys in TOPICS. */
  topics: string[];
  things: ThingId[];
  /** Keys in the furniture catalogue and the wardrobe, also of what stands in places that stay. */
  items: string[];
  /**
   * Starts of words. Nobody says a phrase or a line with one of these, because many are about a theme without being in its
   * topic.
   */
  words: string[];
  /** The theme that this one is a part of, and disappears with. */
  partOf?: string;
}

export const THEMES: Theme[] = [
  {
    id: 'pirates',
    name: texts.themes.pirates.name,
    description: texts.themes.pirates.description,
    icon: 'palm',
    places: ['pirateCove'],
    activities: ['juiceBar', 'raftRace', 'treasureMaps', 'turtleBeach'],
    topics: ['treasure'],
    things: ['shovel'],
    items: ['mooring', 'blender', 'blueberryCrate', 'pineappleCrate', 'strawberryCrate'],
    words: [
      'pirate',
      'treasure',
      'raft',
      'parrot',
      'shovel',
      'captain',
      'turtle',
      'island',
      'juice',
      'red and blue',
      'somebody dug',
    ],
  },
  {
    id: 'magic',
    name: texts.themes.magic.name,
    description: texts.themes.magic.description,
    icon: 'castle',
    places: ['castle', 'castleHall', 'robeTower', 'wandShop'],
    activities: ['wandShop', 'broomFlight', 'runawayBooks'],
    topics: ['magic'],
    things: ['wand', 'broom'],
    items: [
      'castleWall',
      'castleTower',
      'lowCastleWall',
      'castleWindow',
      'wandRack',
      'starJar',
      'wandTree',
      'crystalRock',
      'crystalBall',
      'wizardHat',
      'robe',
    ],
    words: ['castle', 'wizard', 'wand', 'magic', 'spell', 'cauldron', 'broom', 'robe', 'crystal', 'a star flew'],
  },
  {
    id: 'dragons',
    name: texts.themes.dragons.name,
    description: texts.themes.dragons.description,
    icon: 'dragon',
    places: ['dragonNursery'],
    activities: ['dragonNursery'],
    topics: ['dragons'],
    things: [],
    items: ['dragonEgg', 'strawNest', 'dragonJacket'],
    words: ['dragon', 'every hiccup'],
    partOf: 'magic',
  },
  {
    id: 'nightCity',
    name: texts.themes.nightCity.name,
    description: texts.themes.nightCity.description,
    icon: 'city',
    places: ['nightCity', 'detectiveAgency', 'musicStudio'],
    activities: ['rooftopRun', 'cases', 'noodles'],
    topics: ['nightCity'],
    things: ['skates'],
    items: [
      'monorailTrack',
      'eggTray',
      'fishCakeTray',
      'greenSoupPot',
      'mushroomTray',
      'noodleBowl',
      'redSoupPot',
      'thickNoodleBox',
      'thinNoodleBox',
      'starKeyboard',
      'studioHeadphones',
    ],
    words: ['night city', 'skat', 'monorail', 'noodle', 'detective', 'mystery', 'clue'],
  },
  {
    id: 'inventors',
    name: texts.themes.inventors.name,
    description: texts.themes.inventors.description,
    icon: 'cog',
    places: ['inventorsYard', 'workshop', 'robotKennel'],
    activities: ['craneStacking', 'oddMachine', 'repairShop', 'robotKennel', 'scrapyardRun'],
    topics: ['inventors'],
    things: ['spool'],
    items: [
      'yardFence',
      'crateStack',
      'pipeRail',
      'scrapGate',
      'scrapPanel',
      'swirlGate',
      'tyreStack',
      'whirligig',
      'bigFan',
      'bubbleMachine',
      'chime',
      'countingCog',
      'floorPlate',
      'hourglass',
      'lever',
      'railwaySwitch',
      'secretBookcase',
      'sparkClock',
      'toyTrain',
      'twinLock',
      'batteryCharger',
      'bulbOven',
      'cogPress',
      'oilBarrel',
      'springWinder',
      'blueprintTable',
      'toolWall',
      'robotBed',
    ],
    words: [
      'inventor',
      'wire',
      'crane',
      'machine',
      'workshop',
      'repair',
      'kennel',
      'lever',
      'propeller',
      'scrapyard',
      'maze',
    ],
  },
  {
    id: 'sport',
    name: texts.themes.sport.name,
    description: texts.themes.sport.description,
    icon: 'basketball',
    places: ['gym', 'sportsGrounds'],
    activities: ['basketball', 'hurdles', 'tableFootball'],
    topics: ['sport'],
    things: [],
    items: [
      'ballRack',
      'bleachers',
      'court',
      'finishLine',
      'foosball',
      'gymBench',
      'gymMat',
      'hoop',
      'hurdle',
      'lockers',
      'pennants',
      'runningTrack',
      'trafficCone',
      'waterCooler',
    ],
    words: ['gym', 'sports', 'basketball', 'table football', 'hurdle'],
  },
  {
    id: 'fishing',
    name: texts.themes.fishing.name,
    description: texts.themes.fishing.description,
    icon: 'fish',
    places: [],
    activities: ['fishing'],
    topics: ['fishing'],
    things: [],
    items: ['fishingSpot'],
    words: ['fishing', 'every fish'],
  },
  {
    id: 'arcade',
    name: texts.themes.arcade.name,
    description: texts.themes.arcade.description,
    icon: 'visitor',
    places: [],
    activities: ['spaceVisitors'],
    topics: ['arcade'],
    things: [],
    items: ['arcade'],
    words: ['arcade', 'space visitor'],
  },
  {
    id: 'music',
    name: texts.themes.music.name,
    description: texts.themes.music.description,
    icon: 'note',
    places: [],
    activities: ['danceSteps'],
    topics: ['dance'],
    things: [],
    items: ['jukebox', 'dance', 'bigSpeaker'],
    words: ['jukebox', 'dance floor', 'dance part', 'dance steps', 'party for dusty'],
  },
];

/** The public rooms that are always there. */
export const FIXED_PLACES: PlaceId[] = ['grounds', 'clubhouse', 'greenhouse', 'shelter'];
