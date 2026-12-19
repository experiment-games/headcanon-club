import { pickRandom } from '../random';
import type { Clothes, ClothingSlot, WornGarment } from '../types';
import { BOTTOMS } from './bottoms';
import type {
  BottomsDefinition,
  ExtraDefinition,
  FaceWearDefinition,
  HatDefinition,
  ShoesDefinition,
  TopDefinition,
} from './definition';
import { EXTRAS } from './extras';
import { FACE_WEAR } from './faceWear';
import { HATS } from './hats';
import { SHOES } from './shoes';
import { TOPS } from './tops';

const RED = '#ee5a5a';

/** In coins. Everything that is not free has this price, so that clothing never shows how much someone has. */
export const GARMENT_PRICE = 4;

/** How often a guest wears something that they could also go without. */
const OPTIONAL_GARMENT_CHANCE = 0.3;

interface SlotDefinitions {
  hat: HatDefinition;
  face: FaceWearDefinition;
  top: TopDefinition;
  bottoms: BottomsDefinition;
  shoes: ShoesDefinition;
  extra: ExtraDefinition;
}

const DEFINITIONS: { [Slot in ClothingSlot]: Record<string, SlotDefinitions[Slot]> } = {
  hat: HATS,
  face: FACE_WEAR,
  top: TOPS,
  bottoms: BOTTOMS,
  shoes: SHOES,
  extra: EXTRAS,
};

export type GarmentId =
  | keyof typeof HATS
  | keyof typeof FACE_WEAR
  | keyof typeof TOPS
  | keyof typeof BOTTOMS
  | keyof typeof SHOES
  | keyof typeof EXTRAS;

/** What menus show of a piece of clothing. */
export interface Garment {
  id: string;
  slot: ClothingSlot;
  name: string;
  searchWords?: string;
  /** In coins. Without a price, it is free. */
  unlockPrice?: number;
  firstColour: string;
  pictureFacing: number;
}

export const CLOTHING_SLOTS = Object.keys(DEFINITIONS) as ClothingSlot[];

/** Everyone always wears something in these. The others can be empty. */
export const REQUIRED_SLOTS = ['top', 'bottoms', 'shoes'] as const satisfies ClothingSlot[];

/** Every piece of clothing, by id. */
export const WARDROBE: Record<string, Garment> = Object.fromEntries(
  CLOTHING_SLOTS.flatMap((slot) =>
    Object.entries(DEFINITIONS[slot]).map(
      ([id, { name, searchWords, isUnlockable, firstColour = RED, pictureFacing = 1 }]) => [
        id,
        { id, slot, name, searchWords, unlockPrice: isUnlockable && GARMENT_PRICE, firstColour, pictureFacing },
      ],
    ),
  ),
);

/** All clothing comes in all of these. */
export const CLOTHING_COLOURS = [
  { name: 'Red', colour: RED },
  { name: 'Coral', colour: '#ff7a6b' },
  { name: 'Yellow', colour: '#ffc94d' },
  { name: 'Green', colour: '#6cc873' },
  { name: 'Turquoise', colour: '#4fd1b8' },
  { name: 'Blue', colour: '#3f7fe0' },
  { name: 'Violet', colour: '#7b6cf6' },
  { name: 'Pink', colour: '#e2559a' },
  { name: 'Cream', colour: '#f6efe2' },
  { name: 'Grey', colour: '#8d96b3' },
  { name: 'Brown', colour: '#6b4a2f' },
  { name: 'Dark green', colour: '#1f5c57' },
  { name: 'Navy', colour: '#2f376b' },
  { name: 'Purple', colour: '#4a3b6b' },
  { name: 'Charcoal', colour: '#3a3658' },
  { name: 'Black', colour: '#2a2740' },
];

export function isGarment(item: object): item is Garment {
  return 'slot' in item;
}

export function isRequiredSlot(slot: ClothingSlot): boolean {
  return REQUIRED_SLOTS.some((required) => required === slot);
}

export function listGarments(slot: ClothingSlot): Garment[] {
  return Object.values(WARDROBE).filter((garment) => garment.slot === slot);
}

/** Gets how to draw what someone wears in a slot, or undefined for nothing. */
export function getWornDefinition<Slot extends ClothingSlot>(
  clothes: Clothes,
  slot: Slot,
): SlotDefinitions[Slot] | undefined {
  const worn: WornGarment | undefined = clothes[slot];

  return worn && DEFINITIONS[slot][worn.id];
}

/** Creates clothes from the colour of each piece. */
export function wear(colours: Partial<Record<GarmentId, string>>): Clothes {
  const clothes = Object.fromEntries(
    Object.entries(colours).map(([id, colour]) => [WARDROBE[id].slot, { id, colour }]),
  ) as Partial<Clothes>;

  return {
    top: { id: 'tshirt', colour: '#3f7fe0' },
    bottoms: { id: 'trousers', colour: '#2a2740' },
    shoes: { id: 'shoes', colour: '#3a3658' },
    ...clothes,
  };
}

function isUsable(slot: ClothingSlot, worn: WornGarment | undefined): worn is WornGarment {
  return WARDROBE[worn?.id ?? '']?.slot === slot && CLOTHING_COLOURS.some(({ colour }) => colour === worn?.colour);
}

/** Restores saved clothes, without what doesn't exist or isn't available. */
export function restoreClothes(saved: Clothes, isAvailable: (garment: Garment) => boolean): Clothes {
  const clothes = wear({});

  for (const slot of CLOTHING_SLOTS) {
    const worn = saved[slot];

    if (isUsable(slot, worn) && isAvailable(WARDROBE[worn.id])) {
      clothes[slot] = { id: worn.id, colour: worn.colour };
    }
  }

  return clothes;
}

/** Picks something for every slot out of what is available. */
export function createRandomClothes(isAvailable: (garment: Garment) => boolean = () => true): Clothes {
  const clothes = wear({});

  for (const slot of CLOTHING_SLOTS) {
    if (isRequiredSlot(slot) || Math.random() < OPTIONAL_GARMENT_CHANCE) {
      const { id } = pickRandom(listGarments(slot).filter(isAvailable));
      clothes[slot] = { id, colour: pickRandom(CLOTHING_COLOURS).colour };
    }
  }

  return clothes;
}
