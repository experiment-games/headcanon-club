import type { PropName } from '../avatar/props';
import type { IconName } from '../drawing/icons';
import type { Character, Context2D, Furniture, Point, Point3D, Room, Vector } from '../types';

/** The parts of the Play menu, in alphabetical order, which is how they are shown. */
export const ACTIVITY_GROUPS = {
  game: 'Games',
  help: 'Help',
  sport: 'Sport',
  work: 'Work',
};

export type ActivityGroup = keyof typeof ACTIVITY_GROUPS;

/** An icon that floats above someone or something. */
export interface Marker {
  target: Character | Furniture;
  icon: IconName;
  /**
   * A wish is what someone or something needs, and a source is where to get it. A result only shows how it went, and
   * can't be clicked.
   */
  kind: 'wish' | 'source' | 'result';
  /** In pixels above the floor. Only for furniture, because markers above characters follow their height. */
  height?: number;
  /** Whether the player is carrying what is wished for. */
  isReady?: boolean;
  /** Draws attention to it, because the player needs it first. */
  isHinted?: boolean;
  /** Shows how far along something is, from 0 to 1. */
  progress?: number;
  /** Points out what to click next, for a player who is new to this. */
  hasArrow?: boolean;
}

/** A tile that shows where to go, or is kept dark so that others stand out. */
export interface LitTile {
  tile: Point;
  /** Null for a dark tile. */
  colour: string | null;
}

/** Something in the air. The position is that of its bottom: x and y in tiles, z in pixels. */
export interface FlyingProp extends Point3D {
  prop: PropName;
}

/** A bar with a marker that goes back and forth. Everything is between 0 and 1. */
export interface Aim {
  position: number;
  targetStart: number;
  targetEnd: number;
}

/**
 * A picture that covers the room, for something that has to be played from up close. Its size and all positions in it are
 * in low-resolution pixels.
 */
export interface CloseUp {
  width: number;
  height: number;
  draw: (context: Context2D) => void;
  /** Follows the mouse or a finger, also outside of the picture. */
  pointAt: (point: Point) => void;
  /** Goes left or up (-1), or right or down (1), for as long as a key is held. */
  steer: (direction: Vector, seconds: number) => void;
  /** A click, a tap or the space bar. */
  press: () => void;
}

/**
 * Something that the player can do to earn coins. The rest of the game works with any activity, so extend this when an
 * activity needs something special.
 */
export interface Activity {
  /** Counts are saved by id, so don't rename it. */
  id: string;
  name: string;
  icon: IconName;
  group: ActivityGroup;
  /** One short sentence for players who are new to this. */
  hint: string;
  /** What is counted: an icon, and what it stands for. */
  countIcon: IconName;
  countLabel: string;
  /** The public room where this can be done. */
  home: Room;
  /** Whether this can also be done in a player's own room. */
  isForOwnRooms?: boolean;
  /** Whether a room already has all furniture for this. Only for what can be done in a player's own room. */
  hasFurnitureFor?: (room: Room) => boolean;
  /** Key in the furniture catalogue. A click on this piece starts the activity, in every room where that is possible. */
  startsAt?: string;
  /** Whether bots have to stay off the dance floor. */
  needsDanceFloor?: boolean;
  start: () => void;
  stop: () => void;
  /** Removes everything that is still there after stopping, because the player is leaving the room. */
  clear?: () => void;
  /** Runs every frame, also while this isn't being done: customers still have to walk out after work. */
  update?: (seconds: number) => void;
  /** Adds what is missing from a player's own room. */
  prepareRoom?: () => void;
  /** Goes before all other clicks in the room. These return whether they did something. */
  clickAnywhere?: () => boolean;
  clickTile?: (tile: Point) => boolean;
  clickCharacter?: (character: Character) => boolean;
  clickFurniture?: (furniture: Furniture) => boolean;
  listMarkers?: () => Marker[];
  listLitTiles?: () => LitTile[];
  listFlyingProps?: () => FlyingProp[];
  getAim?: () => Aim | null;
  getCloseUp?: () => CloseUp | null;
}
