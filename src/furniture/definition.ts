import type { FloorSurface } from '../drawing/floors';
import type { WallSurface } from '../drawing/walls';
import type { Sky } from '../rendering/sky';
import type { Character, Fill, Furniture, Point3D, Room, Vector } from '../types';
import type { Category } from './categories';

/** Parts of a seat that are drawn in front of whoever is sitting, depending on the rotation. */
export type SeatPart = 'back' | 'leftArm' | 'rightArm';

export type AddBox = (
  minX: number,
  minY: number,
  minZ: number,
  maxX: number,
  maxY: number,
  maxZ: number,
  fill: Fill,
  seatPart?: SeatPart,
) => void;

/** Adds a box whose top is smaller than its bottom, by the taper (in tiles) on every side. */
export type AddTaperedBox = (
  minX: number,
  minY: number,
  minZ: number,
  maxX: number,
  maxY: number,
  maxZ: number,
  taper: number,
  fill: Fill,
) => void;

/** Adds a see-through box, which is drawn over everything inside it. */
export type AddGlass = (
  minX: number,
  minY: number,
  minZ: number,
  maxX: number,
  maxY: number,
  maxZ: number,
  fill: Fill,
) => void;

export type AddLeaf = (stem: Point3D, tip: Point3D, width: number, colour: string) => void;

/** The shapes that furniture is made of. They all turn along when the item is rotated. */
export interface ShapeBuilder {
  addBox: AddBox;
  addTaperedBox: AddTaperedBox;
  addGlass: AddGlass;
  addLeaf: AddLeaf;
}

/** Room conditions that change how furniture looks. */
export interface Surroundings {
  musicOn: boolean;
  beat: number;
}

/** Room conditions that change how items on a wall look. */
export interface WallSurroundings {
  /** The colour of painted wood in the current wall style. */
  trim: string;
  sky: Sky;
  /** From 0 (day) to 1 (night). */
  darkness: number;
  /** Seconds since the start. */
  now: number;
}

export interface FurnitureLight {
  /** Height above the floor. */
  z: number;
  radius: number;
  colour: string;
  intensity: number;
  /** Adds colour, but does not push back the dark. */
  glowOnly?: boolean;
}

/**
 * What the logic of an item can work with. Items can't import from `src/world/`, because that depends on the
 * catalogue. Add what a new item needs here.
 */
export interface FurnitureContext {
  furniture: Furniture;
  room: Room;
  setMusic: (isOn: boolean) => void;
}

export interface UseContext extends FurnitureContext {
  /** Who clicked the item. */
  user: Character;
}

/** What happens when someone clicks an item. */
export interface Interaction {
  /**
   * Whether it can be used right now. Without this, it always can. While it can't, a click does what it would do without
   * an interaction.
   */
  isAvailable?: (context: UseContext) => boolean;
  use: (context: UseContext) => void;
}

interface BaseDefinition {
  name: string;
  category: Category;
  /** Other words that find the item in the catalogue, besides its name and category. */
  searchWords?: string;
  /** In coins. Without a price, the item is free. */
  unlockPrice?: number;
  /** Size in tiles, before rotation. */
  width: number;
  depth: number;
  seats?: Vector[];
  seatHeight?: number;
  /** How many states a placed piece can be in, such as 2 for off and on. They are numbered from 0, and saved. */
  stateCount?: number;
  /** The state of a piece that was just placed. Without this, it is 0. */
  initialState?: number;
  /** Which version of the item to draw, numbered from 0. Without this, it is the state. */
  getVariant?: (state: number, surroundings: Surroundings) => number;
  frameCount?: number;
  framesPerSecond?: number;
  /** Whether it is a bar counter with something on it, so it can stand between other counters. */
  isCounter?: boolean;
  /** Whether guests come here to dance. */
  isDanceFloor?: boolean;
  /** Goes before sitting down, if the item also has seats. */
  interaction?: Interaction;
  /** Runs after a player has removed a piece from the room. */
  onRemove?: (context: FurnitureContext) => void;
  getLight?: (furniture: Furniture, surroundings: Surroundings) => FurnitureLight | null;
}

export interface SolidDefinition extends BaseDefinition {
  isFlat?: false;
  isOnWall?: false;
  build: (shapes: ShapeBuilder, variant: number, frame: number) => void;
}

/** Lies on the floor and can be walked over. */
export interface FlatDefinition extends BaseDefinition {
  isFlat: true;
  isOnWall?: false;
  draw: (floor: FloorSurface, surroundings: Surroundings, variant: number) => void;
}

/** Hangs on a wall, always at the same height. Its depth is how many tiles of the wall it covers. */
export interface WallDefinition extends BaseDefinition {
  isFlat?: false;
  isOnWall: true;
  /** It covers no floor. */
  width: 0;
  /** In pixels above the floor. */
  bottom: number;
  top: number;
  /** The part that lets light through: across in tiles from its left edge, height in pixels above the floor. */
  glass?: { left: number; right: number; bottom: number; top: number };
  draw: (wall: WallSurface, surroundings: WallSurroundings, variant: number) => void;
}

/** What a file in `items/` describes. */
export type ItemDefinition = SolidDefinition | FlatDefinition | WallDefinition;

export type FurnitureDefinition = ItemDefinition & { id: string };
