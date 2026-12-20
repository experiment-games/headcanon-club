import type { BotLineKind } from '../chat/botLines';
import type { IconName } from '../drawing/icons';
import type { Placement, ShapeData, Vector } from '../types';

// The public rooms, with a JSON file for each in `places/`. Developers can change those in the game, see src/editor/.

/** Where someone is when the game starts. The facing is that of a character. */
export type GuestStart = [name: string, x: number, y: number, facing: number];

/** What is in the file of a public room. */
export interface PlaceData extends Required<ShapeData> {
  icon: IconName;
  /** The item that leads here. It stands outside, on the grounds or behind a gate of those. Null for the grounds. */
  building: string | null;
  /** What the guests talk about here. */
  smallTalk: BotLineKind;
  /** The time of day in here, if it is always the same. Null to follow the clock. */
  fixedHour: number | null;
  /** Indexes in FLOORS and WALLS. Places outside don't show them. */
  floor: number;
  wall: number;
  /** The wires of a machine that is always there, with the places of the pieces at both ends. */
  wires: [from: Vector, to: Vector][];
  guests: GuestStart[];
  furniture: Placement[];
}

/** Every public room, in the order in which players see them. Ids are in saved games, so don't rename them. */
export const PLACE_IDS = [
  'grounds',
  'clubhouse',
  'greenhouse',
  'gym',
  'shelter',
  'sportsGrounds',
  'castle',
  'castleHall',
  'robeTower',
  'dragonNursery',
  'wandShop',
  'pirateCove',
  'nightCity',
  'detectiveAgency',
  'musicStudio',
  'inventorsYard',
  'workshop',
  'robotKennel',
] as const;

export type PlaceId = (typeof PLACE_IDS)[number];

const PLACE_FILES = import.meta.glob<PlaceData>('./places/*.json', { eager: true, import: 'default' });

export function getPlaceData(id: PlaceId): PlaceData {
  return PLACE_FILES[`./places/${id}.json`];
}
