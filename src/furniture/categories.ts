import { texts } from '../languages/texts';

/** The parts of the catalogue, in the order in which they are shown. The picture is the id of an item that shows what is in it. */
export const CATEGORIES = {
  seats: { name: texts.categories.seats, picture: 'sofa' },
  tables: { name: texts.categories.tables, picture: 'table' },
  lights: { name: texts.categories.lights, picture: 'lamp' },
  fun: { name: texts.categories.fun, picture: 'jukebox' },
  machines: { name: texts.categories.machines, picture: 'lever' },
  work: { name: texts.categories.work, picture: 'coffeeMachine' },
  decoration: { name: texts.categories.decoration, picture: 'plant' },
  garden: { name: texts.categories.garden, picture: 'planter' },
  sport: { name: texts.categories.sport, picture: 'hoop' },
  pets: { name: texts.categories.pets, picture: 'petBowls' },
  walls: { name: texts.categories.walls, picture: 'painting' },
  /** Only for public rooms, so players never see it. */
  scenery: { name: texts.categories.scenery, picture: 'tree' },
};

export type Category = keyof typeof CATEGORIES;

export const CATEGORY_IDS = Object.keys(CATEGORIES) as Category[];
