import type { Pose } from './avatar/posture';
import type { PropName } from './avatar/props';

export interface Point {
  x: number;
  y: number;
}

export interface Point3D extends Point {
  z: number;
}

/** A straight line between two points. */
export type Line3D = [start: Point3D, end: Point3D];

/** An x and y pair, for drawing code that handles many of them. */
export type Vector = [x: number, y: number];

/** A place for furniture. The rotation is 0-3, in steps of 90 degrees. */
export interface Spot extends Point {
  rotation: number;
}

/** Left walls run along the y axis, right walls along the x axis. */
export type WallSide = 'left' | 'right';

/** The flat surface that a wall is on. The position is the x of a left wall, or the y of a right wall. */
export interface WallPlane {
  side: WallSide;
  position: number;
}

/** A wall, or a part of one. It starts and ends at a y on a left wall, and at an x on a right wall. */
export interface WallSpan extends WallPlane {
  start: number;
  end: number;
}

/** A wall of a room. Where the floor is lower, the wall starts lower too, but all walls of a room end at the same height. */
export interface Wall extends WallSpan {
  /** How high the floor along it is, in pixels. Along steps, this is where they start. */
  base: number;
}

/** The floor of a tile: how high its back corner is, and how much it rises over the tile along x and y. All in pixels. */
export interface TileFloor {
  height: number;
  slopeX: number;
  slopeY: number;
}

/** A point on a wall. The distance is a y on a left wall, and an x on a right wall. The height is in pixels, from its base. */
export interface WallPoint {
  wall: Wall;
  distance: number;
  height: number;
}

export type Context2D = CanvasRenderingContext2D;

export interface Sprite {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  /** Non-zero where the sprite has a pixel: 1 inside it and 2 on its outline. Used to find out what was clicked. */
  mask: Uint8Array;
}

/** A placed piece of furniture. On a wall, x and y are where it starts, which can be halfway a tile. */
export interface Furniture {
  id: number;
  /** Key in the furniture catalogue. */
  type: string;
  x: number;
  y: number;
  /** 0-3, in steps of 90 degrees. */
  rotation: number;
  state: number;
  /** Who has claimed each seat. */
  occupants: (Character | null)[];
}

/** Takes sparks from one piece to another in the same room. */
export interface Wire {
  from: Furniture;
  to: Furniture;
}

export interface Seat {
  furniture: Furniture;
  index: number;
}

export interface Look {
  /** Index in BODY_SHAPES. */
  body: number;
  skin: string;
  hair: string;
  /** Index in HAIR_STYLES. */
  style: number;
  clothes: Clothes;
}

/** Where clothing goes. Nobody can wear two things in the same slot. */
export type ClothingSlot = 'hat' | 'face' | 'top' | 'bottoms' | 'shoes' | 'extra';

export interface WornGarment {
  /** Key in WARDROBE. */
  id: string;
  colour: string;
  /** The colour of its edges. Only for clothing that has those. */
  trim?: string;
}

/** What someone wears. Nobody goes without the first three. */
export interface Clothes extends Partial<Record<ClothingSlot, WornGarment>> {
  top: WornGarment;
  bottoms: WornGarment;
  shoes: WornGarment;
}

export interface AnimalLook {
  species: 'cat' | 'dog' | 'rabbit' | 'dragon' | 'turtle' | 'robot';
  /** The colour of its paint, for a robot. */
  fur: string;
  /** The colour of the paws, chest and muzzle. */
  light: string;
  /** Also that of the horns and spikes of a dragon. */
  ears: string;
  /** Has to stand out from the fur. */
  eyes: string;
  /** A dragon has wings in this colour instead, a turtle its shell, and a robot its arms and antenna. */
  collar: string;
}

/** What a character does when it arrives. */
export interface Goal {
  seat?: Seat;
  onArrive?: () => void;
}

/** How a character moves, for what is drawn. It follows what the character does, with some delay. */
export interface Animation {
  /** Like the facing of a character, but it can be halfway two of them while turning. */
  facing: number;
  pose: Pose;
  /** How far the character is into the pose, from 0 (standing) to 1. */
  blend: number;
  /** In tiles, since the character started walking. */
  walkedDistance: number;
  /** How far the character is above the floor, in pixels. */
  lift: number;
  isSeated: boolean;
}

export interface Character {
  kind: 'avatar' | 'animal' | 'vacuum';
  name: string;
  x: number;
  y: number;
  /** The tile being stepped onto, if walking. If it is further away, the character leaps over what is in between. */
  nextTile: Point | null;
  /** How far along the current step is, from 0 to 1. */
  stepProgress: number;
  stepDuration: number;
  /** Seconds per straight step. Diagonal steps take longer. */
  baseStepDuration: number;
  /** Seconds per straight step for someone who runs, or null for someone who walks. */
  runStepDuration: number | null;
  path: Point[];
  goal: Goal | null;
  /** 0-7, in steps of 45 degrees: 0 = +x, 2 = +y, 4 = -x, 6 = -y. */
  facing: number;
  seat: Seat | null;
  /** Whether the character is on a broom, which is only possible outside. */
  isFlying: boolean;
  /** Whether the character has skates on, which is only possible outside. */
  isSkating: boolean;
  /** How high the rail is that the character slides along during a leap, in pixels. Null for any other leap. */
  railHeight: number | null;
  gesture: 'wave' | 'throw' | 'cast' | 'dig' | 'trick' | 'dance' | null;
  /** When any gesture but a dance ends. */
  gestureUntil: number;
  /** What the character carries in its hand. */
  heldProp: PropName | null;
  /** How far the arm that carries things is held out, from 0 to 1. */
  armReach: number;
  animationTime: number;
  animation: Animation;
  /** Seconds until a bot decides what to do next. */
  thinkDelay: number;
  isPlayer?: boolean;
  role?: 'bartender' | 'customer' | 'runner';
  /** Only for animals. */
  animal?: AnimalLook;
  /** Only for avatars. */
  look?: Look;
  lastDirection?: Vector;
}

/** What a place outside is made of. Nobody can walk on water or on the sea. */
export type GroundKind =
  'grass' | 'path' | 'plaza' | 'sand' | 'water' | 'sea' | 'jetty' | 'road' | 'pavement' | 'plates';

/** What the land around a place outside is made of. Nobody can go there. */
export type WildGround = 'meadow' | 'woods' | 'lane' | 'sand' | 'water' | 'sea' | 'city';

/** The type, x, y and rotation of a piece of furniture, and its state if that isn't the usual one. */
export type Placement = [type: string, x: number, y: number, rotation: number, state?: number];

/** What a room looks like without its furniture, as it is in JSON files. */
export interface ShapeData {
  name: string;
  /** The tile where people come in. */
  door: Vector;
  /** See RoomShape. */
  tiles: string[];
  /**
   * How high the floor is, with a digit for the level of every tile. Tiles with > go down along x, and those with v along
   * y. Together they go from the level before them to the one after them.
   */
  levels: string[];
  isOutdoors?: boolean;
  isAlwaysSummer?: boolean;
  /** What can be seen in the distance from a place outside. */
  landmarks?: Placement[];
}

export interface RoomShape {
  id: string;
  name: string;
  width: number;
  depth: number;
  /** One text per y and one letter per x: a # for floor, a dot for nothing, or the letter of a kind of ground. */
  tiles: string[];
  /** The height of every tile, as [y][x]. It never gets higher towards the front. */
  floors: TileFloor[][];
  /** In pixels. */
  highestFloor: number;
  /** The tile where people come in. Inside, the door is behind it in a left wall. */
  door: Point;
  /** From left to right on the screen. There are none outside. */
  walls: Wall[];
  isOutdoors: boolean;
  /** Whether it never snows there. */
  isAlwaysSummer: boolean;
  /** What can be seen in the distance from a place outside. */
  landmarks: Placement[];
}

/** Somewhere to go to. */
export interface Destination {
  room: Room;
  tile: Point;
  /** Like the facing of a character. Without this, it is 0. */
  facing?: number;
}

export interface Room {
  /** What the player called it. Empty for a room without a name of its own, and for a public one. */
  name: string;
  shape: RoomShape;
  /** Indexes in FLOORS and WALLS. */
  floor: number;
  wall: number;
  furniture: Furniture[];
  wires: Wire[];
  /** Everyone who is inside. Nobody moves while the player is in another room. */
  characters: Character[];
  musicOn: boolean;
  /** The time of day in here, if it is always the same. Null to follow the clock. */
  fixedHour: number | null;
}
