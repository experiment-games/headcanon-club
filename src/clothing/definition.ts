import type { Sculptor } from '../drawing/solids';
import type { Line3D, Point3D } from '../types';

/** The upper body, before it leans or turns. The middle is in tiles, the heights are in pixels. */
export interface Torso {
  x: number;
  y: number;
  /** Where the surface is at its furthest. Parts on it start at x, because the rest of the body can be further back. */
  front: number;
  back: number;
  /** From the middle to the side. */
  shoulderWidth: number;
  hipWidth: number;
  bottom: number;
  top: number;
  /** How far down something can hang at the back, such as a cape. Higher for someone seated. */
  hangingBottom: number;
}

/** A stand in the club where something hangs, a spot on a treasure map, or an activity with clothing to collect. */
export type FindingPlace = 'stand' | 'treasure' | 'activity';

interface BaseGarment {
  name: string;
  /** Other words that find it in the Unlock panel, besides its name. */
  searchWords?: string;
  /** Costs coins. Without this, it is free. Everything that costs coins has the same price. */
  isUnlockable?: true;
  /** The colour that it has at first, out of CLOTHING_COLOURS. Without this, it is red. */
  firstColour?: string;
  /** The facing (0-7) that shows it best on a picture. Without this, it is the front. */
  pictureFacing?: number;
  /** Is free, but players have to find it first. */
  foundAt?: FindingPlace;
  /** The id of the activity that it is collected with. */
  collectedWith?: string;
}

export interface HatDefinition extends BaseGarment {
  /** Where hair has to end to fit under it, as a part of the size of the head: 0 in its middle and 1 at its top. */
  hairLimit?: number;
  build: (sculptor: Sculptor, head: Point3D, colour: string) => void;
}

/** Glasses, or something else on the face. */
export interface FaceWearDefinition extends BaseGarment {
  hasFrames?: boolean;
  /** The colours of dark glass, from left to right on the screen. Without them, the eyes are visible. */
  lenses?: [string, string];
  /** Which eyes have a patch, from left to right on the screen for someone who looks at the camera. */
  patches?: [boolean, boolean];
  /** With a hat on, nothing can stick out above the face. */
  build?: (sculptor: Sculptor, head: Point3D, colour: string, hasHat: boolean) => void;
}

export interface TopDefinition extends BaseGarment {
  hasLongSleeves?: boolean;
  /** The colour of gloves without fingers. Without this, the hands are bare. */
  gloves?: string;
  /** The colours of the body from bottom to top, instead of a single one. */
  getStripes?: (colour: string) => string[];
  /** The colour that its edges have at first, out of CLOTHING_COLOURS. Without this, it has no edges to colour. */
  firstTrim?: string;
  /** Adds parts that move along with the upper body. They belong to the same shape until a new one is started. */
  addDetails?: (sculptor: Sculptor, torso: Torso, colour: string, trim: string) => void;
  /** Adds what hangs around both legs, over the bottoms. A skirt or bib of those is hidden under it. */
  addSkirt?: (sculptor: Sculptor, space: SkirtSpace, colour: string, trim: string) => void;
}

export interface LegColours {
  thigh: string;
  shin: string;
}

/** The middle of the hips, which are as high as the seat for someone seated, and their size from there. */
export interface HipSpace extends Point3D {
  width: number;
  depth: number;
}

export interface SkirtSpace extends HipSpace {
  /** The outside of the thighs, knees and shins as lines along them, to keep the legs inside. Empty for someone seated. */
  legEdges: Line3D[];
  /** The height of the foot that is furthest off the floor, at its ankle. */
  highestAnkle: number;
  isSeated: boolean;
}

export interface BottomsDefinition extends BaseGarment {
  /** The colours of a leg. Without this, both parts have the colour of the garment. */
  getLegColours?: (colour: string, skin: string, leg: number) => LegColours;
  /** Adds what goes around both legs. */
  addSkirt?: (sculptor: Sculptor, space: SkirtSpace, colour: string) => void;
  /** Adds what goes over the top, and moves along with the upper body. */
  addBib?: (sculptor: Sculptor, torso: Torso, colour: string) => void;
}

/** The place of a shoe, in tiles for x and y and in pixels for z. It looks towards +x. */
export interface ShoeSpace {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  bottom: number;
  ankle: number;
}

export interface ShoesDefinition extends BaseGarment {
  build: (sculptor: Sculptor, space: ShoeSpace, colour: string) => void;
}

/** Something around the neck or on the back. */
export interface ExtraDefinition extends BaseGarment {
  build: (sculptor: Sculptor, torso: Torso, colour: string) => void;
}
