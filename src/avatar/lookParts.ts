import { CLOTHING_COLOURS, createWorn, type Garment, isRequiredSlot, listGarments } from '../clothing/wardrobe';
import { fillIn, texts } from '../languages/texts';
import type { ClothingSlot, Look } from '../types';
import { isUnlocked } from '../unlocks';
import { BODY_SHAPES } from './bodyShapes';
import { HAIR_STYLES, LOOK_COLOURS } from './looks';

export type LookPartId = 'body' | 'hair' | ClothingSlot;

/** Something to pick for a part. Looks are never changed, so that a picture can show one before it is picked. */
export interface LookOption {
  name: string;
  apply: (look: Look) => Look;
  isChosen: (look: Look) => boolean;
  /** The facing (0-7) that shows it best. */
  pictureFacing: number;
}

export interface ColourOption {
  name: string;
  colour: string;
}

/** A part of how someone looks, which has a screen of its own. */
export interface LookPart {
  id: LookPartId;
  name: string;
  /** Whether the pictures of the options show the whole person, without a name below them. */
  showsWholePerson?: true;
  /** What the player can pick right now. */
  listOptions: () => LookOption[];
  colours: ColourOption[];
  /** Undefined if there is nothing to colour. */
  getColour: (look: Look) => string | undefined;
  setColour: (look: Look, colour: string) => Look;
  /** The colour of the edges. Undefined if there are none. */
  getTrim?: (look: Look) => string | undefined;
  setTrim?: (look: Look, trim: string) => Look;
}

const FRONT = 1;

/** Dresses someone in a garment, in the colours of what it replaces if there is something. */
export function putOn(look: Look, garment: Garment): Look {
  const { slot, firstColour } = garment;
  const { colour = firstColour, trim } = look.clothes[slot] ?? {};

  return { ...look, clothes: { ...look.clothes, [slot]: createWorn(garment, colour, trim) } };
}

function createGarmentOption(garment: Garment): LookOption {
  const { id, slot, name, pictureFacing } = garment;

  return {
    name,
    apply: (look) => putOn(look, garment),
    isChosen: ({ clothes }) => clothes[slot]?.id === id,
    pictureFacing,
  };
}

function createEmptyOption(slot: ClothingSlot): LookOption {
  return {
    name: texts.lookParts.none,
    apply: (look) => ({ ...look, clothes: { ...look.clothes, [slot]: undefined } }),
    isChosen: ({ clothes }) => !clothes[slot],
    pictureFacing: FRONT,
  };
}

function createClothingPart(slot: ClothingSlot): LookPart {
  return {
    id: slot,
    name: texts.lookParts[slot],
    listOptions: () => [
      ...(isRequiredSlot(slot) ? [] : [createEmptyOption(slot)]),
      ...listGarments(slot).filter(isUnlocked).map(createGarmentOption),
    ],
    colours: CLOTHING_COLOURS,
    getColour: ({ clothes }) => clothes[slot]?.colour,

    setColour(look, colour) {
      const worn = look.clothes[slot];

      return worn ? { ...look, clothes: { ...look.clothes, [slot]: { ...worn, colour } } } : look;
    },

    getTrim: ({ clothes }) => clothes[slot]?.trim,

    setTrim(look, trim) {
      const worn = look.clothes[slot];

      return worn?.trim ? { ...look, clothes: { ...look.clothes, [slot]: { ...worn, trim } } } : look;
    },
  };
}

export const LOOK_PARTS: LookPart[] = [
  {
    id: 'body',
    name: texts.lookParts.body,
    showsWholePerson: true,
    listOptions: () =>
      BODY_SHAPES.map((_shape, body) => ({
        name: fillIn(texts.lookParts.bodyShape, { number: body + 1 }),
        apply: (look) => ({ ...look, body }),
        isChosen: (look) => look.body === body,
        pictureFacing: FRONT,
      })),
    colours: LOOK_COLOURS.skin,
    getColour: ({ skin }) => skin,
    setColour: (look, skin) => ({ ...look, skin }),
  },
  {
    id: 'hair',
    name: texts.lookParts.hair,
    listOptions: () =>
      HAIR_STYLES.map((id, style) => ({
        name: texts.hairStyles[id],
        apply: (look) => ({ ...look, style }),
        isChosen: (look) => look.style === style,
        pictureFacing: FRONT,
      })),
    colours: LOOK_COLOURS.hair,
    getColour: ({ hair }) => hair,
    setColour: (look, hair) => ({ ...look, hair }),
  },
  createClothingPart('hat'),
  createClothingPart('face'),
  createClothingPart('top'),
  createClothingPart('bottoms'),
  createClothingPart('shoes'),
  createClothingPart('extra'),
];
