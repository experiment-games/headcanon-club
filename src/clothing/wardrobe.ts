import { texts } from '../languages/texts';
import { pickRandom } from '../random';
import { isItemInClub } from '../themeChoices';
import type { Clothes, ClothingSlot, WornGarment } from '../types';
import { BOTTOMS } from './bottoms';
import type {
  BottomsDefinition,
  ExtraDefinition,
  FaceWearDefinition,
  FindingPlace,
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

/** In coins. Everything that is not free has this price. */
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
  /** Other words that find it in the Unlock panel, besides its name. */
  searchWords?: string;
  /** In coins. Without a price, it is free. */
  unlockPrice?: number;
  firstColour: string;
  /** The colour that its edges have at first. Without this, it has no edges to colour. */
  firstTrim?: string;
  pictureFacing: number;
  /** Is free, but has to be found first. */
  foundAt?: FindingPlace;
  /** The id of the activity that it is collected with. */
  collectedWith?: string;
}

/** The name of every piece of clothing, and other words that find it, by its id. */
const GARMENT_TEXTS: Record<string, Pick<Garment, 'name' | 'searchWords'>> = texts.clothing;

export const CLOTHING_SLOTS = Object.keys(DEFINITIONS) as ClothingSlot[];

/** Everyone always wears something in these. The others can be empty. */
export const REQUIRED_SLOTS = ['top', 'bottoms', 'shoes'] as const satisfies ClothingSlot[];

/** Every piece of clothing, by id. Ids are in saved games, and can't be the same as those of furniture. */
export const WARDROBE: Record<string, Garment> = Object.fromEntries(
  CLOTHING_SLOTS.flatMap((slot) =>
    Object.entries(DEFINITIONS[slot]).map(
      ([id, { isUnlockable, firstColour = RED, pictureFacing = 1, ...definition }]): [string, Garment] => [
        id,
        {
          id,
          slot,
          ...GARMENT_TEXTS[id],
          unlockPrice: isUnlockable && GARMENT_PRICE,
          firstColour,
          firstTrim: 'firstTrim' in definition ? definition.firstTrim : undefined,
          pictureFacing,
          foundAt: definition.foundAt,
          collectedWith: definition.collectedWith,
        },
      ],
    ),
  ),
);

/** All clothing comes in all of these. */
export const CLOTHING_COLOURS = [
  { name: texts.clothingColours.red, colour: RED },
  { name: texts.clothingColours.coral, colour: '#ff7a6b' },
  { name: texts.clothingColours.yellow, colour: '#ffc94d' },
  { name: texts.clothingColours.green, colour: '#6cc873' },
  { name: texts.clothingColours.turquoise, colour: '#4fd1b8' },
  { name: texts.clothingColours.blue, colour: '#3f7fe0' },
  { name: texts.clothingColours.violet, colour: '#7b6cf6' },
  { name: texts.clothingColours.pink, colour: '#e2559a' },
  { name: texts.clothingColours.cream, colour: '#f6efe2' },
  { name: texts.clothingColours.grey, colour: '#8d96b3' },
  { name: texts.clothingColours.brown, colour: '#6b4a2f' },
  { name: texts.clothingColours.darkGreen, colour: '#1f5c57' },
  { name: texts.clothingColours.navy, colour: '#2f376b' },
  { name: texts.clothingColours.purple, colour: '#4a3b6b' },
  { name: texts.clothingColours.charcoal, colour: '#3a3658' },
  { name: texts.clothingColours.black, colour: '#2a2740' },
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

/** Creates a piece of clothing to wear. Edges have the colour that they have at first, unless another one is given. */
export function createWorn({ id, firstTrim }: Garment, colour: string, trim = firstTrim): WornGarment {
  return firstTrim ? { id, colour, trim } : { id, colour };
}

/** Creates clothes from the colour of each piece, or from its colour and that of its edges. */
export function wear(colours: Partial<Record<GarmentId, string | [colour: string, trim: string]>>): Clothes {
  const clothes = Object.fromEntries(
    Object.entries(colours).map(([id, pieceColours]) => {
      const [colour, trim] = [pieceColours].flat();

      return [WARDROBE[id].slot, createWorn(WARDROBE[id], colour, trim)];
    }),
  ) as Partial<Clothes>;

  return {
    top: { id: 'tshirt', colour: '#3f7fe0' },
    bottoms: { id: 'trousers', colour: '#2a2740' },
    shoes: { id: 'shoes', colour: '#3a3658' },
    ...clothes,
  };
}

function isClothingColour(candidate: string | undefined): boolean {
  return CLOTHING_COLOURS.some(({ colour }) => colour === candidate);
}

function isUsable(slot: ClothingSlot, worn: WornGarment | undefined): worn is WornGarment {
  const garment: Garment | undefined = WARDROBE[worn?.id ?? ''];

  return (
    garment?.slot === slot && isClothingColour(worn?.colour) && (!garment.firstTrim || isClothingColour(worn?.trim))
  );
}

/** Restores saved clothes, without what doesn't exist or isn't available. */
export function restoreClothes(saved: Clothes, isAvailable: (garment: Garment) => boolean): Clothes {
  const clothes = wear({});

  for (const slot of CLOTHING_SLOTS) {
    const worn = saved[slot];

    if (isUsable(slot, worn) && isAvailable(WARDROBE[worn.id])) {
      clothes[slot] = createWorn(WARDROBE[worn.id], worn.colour, worn.trim);
    }
  }

  return clothes;
}

/** Takes off what isn't in the club, and puts on something plain in the same colour where that is needed. */
export function takeOffMissing(clothes: Clothes): Clothes {
  const plain = wear({ tshirt: clothes.top.colour, trousers: clothes.bottoms.colour, shoes: clothes.shoes.colour });
  const kept = Object.entries(clothes).filter(([, worn]) => isItemInClub(WARDROBE[worn.id]));

  return { ...plain, ...Object.fromEntries(kept) };
}

/** Picks something for every slot out of what is available, which is everything in the club for a guest. */
export function createRandomClothes(isAvailable: (garment: Garment) => boolean = isItemInClub): Clothes {
  const clothes = wear({});

  for (const slot of CLOTHING_SLOTS) {
    if (isRequiredSlot(slot) || Math.random() < OPTIONAL_GARMENT_CHANCE) {
      const garment = pickRandom(listGarments(slot).filter(isAvailable));
      const trim = garment.firstTrim && pickRandom(CLOTHING_COLOURS).colour;
      clothes[slot] = createWorn(garment, pickRandom(CLOTHING_COLOURS).colour, trim);
    }
  }

  return clothes;
}
