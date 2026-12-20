/** The parts of the catalogue, in the order in which they are shown. The picture is the id of an item that shows what is in it. */
export const CATEGORIES = {
  seats: { name: 'Seats', picture: 'sofa' },
  tables: { name: 'Tables', picture: 'table' },
  lights: { name: 'Lights', picture: 'lamp' },
  fun: { name: 'Fun', picture: 'jukebox' },
  machines: { name: 'Machines', picture: 'lever' },
  work: { name: 'Work', picture: 'coffeeMachine' },
  decoration: { name: 'Cosy', picture: 'plant' },
  garden: { name: 'Garden', picture: 'planter' },
  sport: { name: 'Sport', picture: 'hoop' },
  pets: { name: 'Pets', picture: 'petBowls' },
  walls: { name: 'Walls', picture: 'painting' },
  /** Only for public rooms, so players never see it. */
  scenery: { name: 'Scenery', picture: 'tree' },
};

export type Category = keyof typeof CATEGORIES;

export const CATEGORY_IDS = Object.keys(CATEGORIES) as Category[];
