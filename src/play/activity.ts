import type { PropName } from '../avatar/props';
import type { IconName } from '../drawing/icons';
import type { Area } from '../drawing/paint';
import { texts } from '../languages/texts';
import type { MagicShape } from '../magic/shapes';
import type { Character, Context2D, Furniture, Point, Point3D, Room, Sprite, Vector } from '../types';
import type { Level } from './level';

/** The parts of the Play menu, in alphabetical order, which is how they are shown. */
export const ACTIVITY_GROUPS = {
  game: texts.activityGroups.game,
  help: texts.activityGroups.help,
  maze: texts.activityGroups.maze,
  sport: texts.activityGroups.sport,
  work: texts.activityGroups.work,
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
  /** Shows how much longer someone waits, from 1 to 0. Only for a wish. */
  patience?: number;
  /** Points out what to click next, for a player who is new to this. */
  hasArrow?: boolean;
  /** Whether it disappears from the screen together with its target, instead of waiting at the edge. */
  staysInPlace?: boolean;
}

/** A tile that shows where to go, or is kept dark so that others stand out. */
export interface LitTile {
  tile: Point;
  /** Null for a dark tile. */
  colour: string | null;
}

/** Something in the air. The position is that of its bottom: x and y in tiles, z in pixels. */
export interface FlyingProp extends Point3D {
  /** Given back to clickFlyingProp(). Two that are shown at the same time never have the same one. */
  id?: number;
  prop: PropName;
  /** What floats above it, in a row. Only the first one matters now, so that stands out. */
  icons?: IconName[];
}

/** Something that an activity draws standing in the room, such as a robot, which the player can click. */
export interface Figure {
  /** Given back to clickFigure(). Two figures that are shown at the same time never have the same one. */
  id: number;
  sprite: Sprite;
  /** Where the feet are inside the sprite. */
  feetX: number;
  feetY: number;
  /** Where its feet are: x and y like those of a character, z in pixels above the floor. */
  x: number;
  y: number;
  z: number;
  /** Whether a click goes through it, to what is behind it. */
  ignoresClicks?: boolean;
  /** Shows a bar above it, with how far along something is from 0 to 1, such as fixing a big robot. */
  bar?: number;
  /** How high the bar is above the feet, in pixels. Without this, it is at the top of the sprite. */
  barHeight?: number;
  /** What the bar is about, at its start. */
  barIcon?: IconName;
  /** In how many equal parts the bar is divided, such as one for every bolt of a big robot. */
  barSections?: number;
}

/** Where a point of a tile is on the screen: 0 and 1 are the edges of the tile along x and y. */
export type TileCorner = (tile: Point, acrossX: number, acrossY: number) => Vector;

/** A bar with a marker that goes back and forth. Everything is between 0 and 1. */
export interface Aim {
  position: number;
  targetStart: number;
  targetEnd: number;
}

/**
 * A picture that covers the room, for something that has to be played from up close. Everything is in low-resolution
 * pixels, and positions are the same as in the rules of the game.
 */
export interface CloseUp {
  /** What a large screen shows, in a frame. */
  picture: Area;
  /** What has to be visible to play. It is as large as possible on a small screen, which the surroundings then fill. */
  focus: Area;
  /** Whether a phone should offer to turn it, because it gets larger on a screen that is wider than high. */
  isBestSideways?: boolean;
  /** Whether a finger picks what it touches, for a game without anything that moves. Otherwise it only tells how far. */
  picksWhatIsTouched?: boolean;
  /** Draws everything in the view. This is the picture on a large screen, and can be any area around the focus. */
  draw: (context: Context2D, view: Area) => void;
  /** Follows the mouse, also outside of the picture. */
  pointAt: (point: Point) => void;
  /** Moves along with a finger, which can be anywhere on the screen, or with the keys. */
  moveBy: (distance: Point) => void;
  /** How far the keys move something, in pixels per second. */
  keySpeed: number;
  /** A click, a tap or the space bar. */
  press: () => void;
  /** Whether nothing happens until the player presses. A start button tells them so. */
  isWaiting: () => boolean;
  /** A few words about what the player points at, if it needs them, and where they go in the picture. */
  getTip?: () => { text: string; place: Point } | null;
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
  /** A few words for players who are new to this. Only for a rule that can't be seen, because markers show the rest. */
  hint?: string;
  /** What is counted: an icon, and what it stands for. */
  countIcon: IconName;
  countLabel: string;
  /** Coins for a finished task at every level, for a game where a harder level asks more for each task. Otherwise one. */
  coinsPerLevel?: Record<Level, number>;
  /** The public room where this can be done. */
  home: Room;
  /**
   * For an activity with things to collect: how many steps of its own earn one, instead of a few finished tasks. The
   * activity counts those steps itself with countTowardsGoal(), such as every part that the player catches.
   */
  stepsPerGoal?: number;
  /** Whether it can start in every place outside, and goes on when the player goes somewhere else. */
  isEverywhere?: boolean;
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
  listFigures?: () => Figure[];
  /** Goes before clicks on the floor. Returns whether it did something. */
  clickFigure?: (id: number) => boolean;
  /** Draws on the floor, before everything that stands there. */
  drawOnFloor?: (context: Context2D, corner: TileCorner) => void;
  /**
   * Whether a room belongs to this activity, because it made it. The activity goes on when the player goes there, and
   * stops when they go anywhere else.
   */
  ownsRoom?: (candidate: Room) => boolean;
  getAim?: () => Aim | null;
  /**
   * For what is played with the wand, which the player then holds all the time. Gets what they drew, or null if that was
   * nothing in particular, and returns whether it did something.
   */
  drawShape?: (shape: MagicShape | null) => boolean;
  /** Everything that can be drawn now. With help, the player can pick from this instead of drawing. */
  listShapes?: () => MagicShape[];
  /**
   * What the player has to see right now, in a room that doesn't fit on the screen. The view also shows the player if
   * there is space for that. Not needed for what has a marker, because those wait at the edge of the screen.
   */
  listSights?: () => Point3D[];
  /**
   * What the view looks at when the sights don't all fit on the screen with space around them, such as the flying book
   * that the player picked. The icons of the others then wait at the edge of the screen.
   */
  getMainSight?: () => Point3D | null;
  /** Goes before clicks on the floor, for a click on the icons above something that flies. Returns whether it did something. */
  clickFlyingProp?: (id: number) => boolean;
  getCloseUp?: () => CloseUp | null;
}
