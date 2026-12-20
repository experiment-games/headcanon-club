import type { IconName } from '../src/drawing/icons';

/** Something in the club that parents can leave out, with every place and chat topic that belongs to it. */
export interface Theme {
  id: string;
  name: string;
  description: string;
  icon: IconName;
  /** Names of public rooms. */
  places: string[];
  /** Keys in TOPICS. */
  topics: string[];
  /** The theme that this one is a part of, and disappears with. */
  partOf?: string;
}

export const THEMES: Theme[] = [
  {
    id: 'pirates',
    name: 'Pirates',
    description: 'The Pirate Cove, treasure maps, the raft race and pirate clothes.',
    icon: 'palm',
    places: ['The Pirate Cove'],
    topics: ['treasure'],
  },
  {
    id: 'magic',
    name: 'Wizards and magic',
    description: 'The castle, wands and spells, the cauldron, flying brooms and robes.',
    icon: 'castle',
    places: ['The Castle', 'The Castle Hall', 'The Robe Tower', 'The Wand Shop'],
    topics: ['magic'],
  },
  {
    id: 'dragons',
    name: 'Dragons',
    description: 'Little dragons to look after. They live at the castle, so they come with the wizards.',
    icon: 'dragon',
    places: ['The Dragon Nursery'],
    topics: ['dragons'],
    partOf: 'magic',
  },
  {
    id: 'nightCity',
    name: 'The night city',
    description: 'Skates and rooftop skating, mysteries, the noodle stand and the music studio.',
    icon: 'city',
    places: ['The Night City', 'The Detective Agency', 'The Music Studio'],
    topics: ['nightCity'],
  },
  {
    id: 'inventors',
    name: 'Inventors',
    description: "Wires and machines, the odd machine, crane stacking, the repair shop and Dusty's little cousins.",
    icon: 'cog',
    places: ["The Inventors' Yard", 'The Workshop', 'The Robot Kennel'],
    topics: ['inventors'],
  },
  {
    id: 'sport',
    name: 'Sport',
    description: 'Basketball, hurdles and table football. Someone can lose, but never loses anything by it.',
    icon: 'basketball',
    places: ['The Gym', 'The Sports Grounds'],
    topics: ['sport'],
  },
  {
    id: 'fishing',
    name: 'Fishing',
    description: 'Fishing in the lake. Every fish goes back into the water.',
    icon: 'fish',
    places: [],
    topics: ['fishing'],
  },
  {
    id: 'arcade',
    name: 'Space visitors',
    description: 'The arcade game, with visitors from space.',
    icon: 'visitor',
    places: [],
    topics: ['arcade'],
  },
  {
    id: 'music',
    name: 'Music and dancing',
    description: 'The jukebox, the dance floor and the dance steps.',
    icon: 'note',
    places: [],
    topics: ['dance'],
  },
];

/** Names of the public rooms that are always there. */
export const OPEN_PLACES = ['The Club Grounds', 'The Clubhouse', 'The Greenhouse', 'The Animal Shelter'];

/** Keys in TOPICS that can't be turned off, because everyone has to be able to say no or to ask for help. */
export const FIXED_TOPICS = ['hello', 'bye', 'reply', 'kind'];
