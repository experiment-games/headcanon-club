import type { FloorSurface } from '../drawing/floors';
import type { Sculptor } from '../drawing/solids';
import type { WallSurface } from '../drawing/walls';
import type { Sky } from '../rendering/sky';
import type { ThingId } from '../things';
import type { Character, Furniture, Room, Vector } from '../types';
import type { Category } from './categories';

/**
 * Parts around someone who is in the item, such as the arms of a seat. Which of them are drawn in front of that person
 * depends on the rotation. The top always is.
 */
export type SurroundingPart = 'back' | 'left' | 'right' | 'front' | 'top';

/**
 * The shapes that solid furniture is made of, with x and y in tiles and z in pixels. The item looks towards +x, and all
 * shapes turn along when it is rotated.
 */
export interface ShapeBuilder extends Omit<Sculptor, 'startShape'> {
  /** Starts a new shape. Everything that is added after it belongs together, without lines in between. */
  startShape: (part?: SurroundingPart) => void;
}

/** Room conditions that change how furniture looks. */
export interface Surroundings {
  musicOn: boolean;
  beat: number;
  /** Whether it is dark enough for lights to go on by themselves. */
  isDark: boolean;
  /** Whether snow lies on everything: only outside, in winter. */
  hasSnow: boolean;
  /** Seconds since the start. */
  now: number;
  /** Whether less should move and change than usual. */
  isCalm: boolean;
}

/** Room conditions that change how items on a wall look. */
export interface WallSurroundings {
  /** The colour of painted wood in the current wall style. */
  trim: string;
  sky: Sky;
  /** From 0 (day) to 1 (night). */
  darkness: number;
  /** Whether there is snow outside. */
  hasSnow: boolean;
  /** Seconds since the start. */
  now: number;
}

export interface FurnitureLight {
  /** Height above the floor. */
  z: number;
  /** In tiles from the back corner of the item, before rotation. Without this, it is the middle of the first tile. */
  position?: Vector;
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
  throwConfetti: () => void;
  /** Has soap bubbles come out of the top of this item. */
  blowBubbles: () => void;
  /** Has the parrot of this item talk. */
  askParrot: () => void;
}

export interface UseContext extends FurnitureContext {
  /** Who clicked the item. */
  user: Character;
}

/** A parrot that is a part of an item, and says again what the player said. In state 1 of the item, it talks. */
export interface ParrotDefinition {
  /** The colour of its name. */
  colour: string;
  /** Where it sits, in tiles from the back corner of the item before rotation, and how high its head is in pixels. */
  place: Vector;
  height: number;
}

export interface Parrot extends ParrotDefinition {
  name: string;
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

/** A spark that comes out of a wire. */
export interface SparkContext {
  furniture: Furniture;
  /** Where the spark comes from. */
  from: Furniture;
  /** Where the one before it came from, if there was one. */
  previousFrom: Furniture | null;
}

/** Where a spark goes next. Without any of these, it goes on right away, along every wire. */
export interface SparkRoute {
  /** Whether it ends here. */
  isStopped?: boolean;
  /** For how many beats of the music it stays here first. */
  heldBeats?: number;
  /** Which wires it takes, for something that sends sparks two ways: the first, third and so on for 0, the others for 1. */
  way?: 0 | 1;
}

export type GrowthNeed = 'seeds' | 'water' | 'compost';

/** The name of an item and other words that find it are in the files of the languages, by its id. */
interface BaseDefinition {
  category: Category;
  /** In coins. Without a price, the item is free. */
  unlockPrice?: number;
  /** Free, but players have to find it first: on a treasure map, or by playing an activity. */
  foundAt?: 'treasure' | 'activity';
  /** The id of the activity that it is collected with. */
  collectedWith?: string;
  /** Size in tiles, before rotation. */
  width: number;
  depth: number;
  /**
   * The tiles that it stands on, if it only hangs high above the others, such as the leaves of a palm. People can walk
   * under those. Without this, it stands on all of them.
   */
  blockedTiles?: Vector[];
  seats?: Vector[];
  seatHeight?: number;
  /** How far above the floor people stand in it, in pixels. Only for something that they can step into. */
  standingHeight?: number;
  /**
   * How high the floor of something is that lifts people up before it takes them along, in pixels, for every state. It
   * goes through these one by one.
   */
  liftSteps?: number[];
  /** How many states a placed piece can be in, such as 2 for off and on. They are numbered from 0, and saved. */
  stateCount?: number;
  /** The state in which people can walk through it, for something that opens. It never closes on someone. */
  openState?: number;
  /** The state of a piece that was just placed. Without this, it is 0. */
  initialState?: number;
  /** Which version of the item to draw, numbered from 0. Without this, it is the state. */
  getVariant?: (state: number, surroundings: Surroundings) => number;
  /**
   * For something that grows: what it needs to get to the next state, for every state in which it needs something. It
   * blooms in all states after that.
   */
  growthNeeds?: GrowthNeed[];
  frameCount?: number;
  framesPerSecond?: number;
  /** Whether it is a bar counter with something on it, so it can stand between other counters. */
  isCounter?: boolean;
  /** The tile in front of the door, for a building or a gate that leads somewhere else. It is next to the item. */
  entrance?: Vector;
  /**
   * The tile in it that people step into from the `entrance`, for something that takes them along, such as a boat. They
   * step out of the same one at the other end. It can be a few tiles away in a straight line, which they leap over.
   * Without this, they go through a door.
   */
  boardingTile?: Vector;
  /**
   * Whether it takes people to the next one in the same state, such as a colour. They are connected within a public
   * room, and through all rooms of a player. It covers a single tile, and people go in and out at its front.
   */
  isTeleporter?: boolean;
  /** Whether players can brew a spell in it, from the `useTile`. */
  isCauldron?: true;
  /** Whether players can make a song at it, from the `useTile`. */
  isStudioDesk?: true;
  /** Whether the spell of a cauldron inside it goes to everyone who stands on it. */
  isMagicCircle?: true;
  /** What everyone can pick up here, to use it in other places too. */
  givesThing?: ThingId;
  /** Key in the wardrobe, for a stand where everyone can try on that piece of clothing. */
  givesGarment?: string;
  /** Next to the item, for something that can only be used from there. Without this, it is any side. */
  useTile?: Vector;
  /** For a building or a wall without an `entrance`, so that nobody can cast a spell on it. */
  isBuilding?: true;
  parrot?: ParrotDefinition;
  /** Whether it is someone, so that nobody can cast a spell on it. */
  isAlive?: true;
  /** Whether people on skates can slide along it. It is low, and one tile wide. */
  isRail?: true;
  /** Whether guests come here to dance. */
  isDanceFloor?: boolean;
  /** Whether animals like to sit here. */
  isPetSpot?: boolean;
  /** Goes before sitting down, if the item also has seats. */
  interaction?: Interaction;
  /**
   * What a spark does here. Without this, it does what a touch does. Something that has this can be set by a touch, so
   * that a touch sends no sparks.
   */
  onSpark?: (context: SparkContext) => SparkRoute;
  /** Whether its wires take turns, so that each way gets a colour of its own. */
  sendsTwoWays?: true;
  /** How many beats of the music there are between the sparks that it sends by itself. Null for a state without any. */
  getSparkBeats?: (state: number) => number | null;
  /** Whether it sends a spark when someone steps on it. It is in state 1 for as long as they stand there. */
  isFloorPlate?: true;
  /** Whether it can do something again right away after a spark, because nothing about it could flash. */
  isQuick?: true;
  /** Runs after a player has removed a piece from the room. */
  onRemove?: (context: FurnitureContext) => void;
  getLight?: (furniture: Furniture, surroundings: Surroundings) => FurnitureLight | null;
}

export interface SolidDefinition extends BaseDefinition {
  isFlat?: false;
  isOnWall?: false;
  /** In pixels. Only for an item that is too tall to stand in a room. */
  height?: number;
  /** How far it reaches below its floor, in pixels. Only for scenery that stands over something lower, such as a bridge. */
  depthBelow?: number;
  /** Whether it stands in water instead, where nobody can walk. Only for scenery. */
  isOnWater?: boolean;
  build: (shapes: ShapeBuilder, variant: number, frame: number) => void;
}

/** Lies on the floor and can be walked over. */
export interface FlatDefinition extends BaseDefinition {
  isFlat: true;
  isOnWall?: false;
  /** Whether it lies on water instead, where nobody can walk. Only for scenery. */
  isOnWater?: boolean;
  /** Only draws it again when something other than the time or the beat changes. */
  draw: (floor: FloorSurface, surroundings: Surroundings, variant: number) => void;
  /** Draws what moves or changes by itself, on top of the rest. This runs every frame, so keep it small. */
  drawMoving?: (floor: FloorSurface, surroundings: Surroundings, variant: number) => void;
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
  /** Only draws it again when something other than the time changes. */
  draw: (wall: WallSurface, surroundings: WallSurroundings, variant: number) => void;
  /** Draws what moves or changes by itself, on top of the rest. This runs every frame, so keep it small. */
  drawMoving?: (wall: WallSurface, surroundings: WallSurroundings, variant: number) => void;
}

/** What a file in `items/` describes. */
export type ItemDefinition = SolidDefinition | FlatDefinition | WallDefinition;

/** An item as it is in the catalogue. */
export type FurnitureDefinition = ItemDefinition & {
  id: string;
  name: string;
  /** Other words that find the item in the catalogue, besides its name and category. */
  searchWords?: string;
  parrot?: Parrot;
};
