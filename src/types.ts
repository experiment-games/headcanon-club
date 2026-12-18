export interface Point {
  x: number;
  y: number;
}

export interface Point3D extends Point {
  z: number;
}

/** An x and y pair, for drawing code that handles many of them. */
export type Vector = [x: number, y: number];

/** A place for furniture. The rotation is 0-3, in steps of 90 degrees. */
export interface Spot extends Point {
  rotation: number;
}

/** The left wall runs along the y axis, the right wall along the x axis. */
export type WallSide = 'left' | 'right';

/** A point on a wall: tiles from the back corner, and pixels above the floor. */
export interface WallPoint {
  side: WallSide;
  distance: number;
  height: number;
}

/** A part of a wall, in tiles from the back corner. */
export interface WallSpan {
  side: WallSide;
  start: number;
  end: number;
}

export type Context2D = CanvasRenderingContext2D;

/** Corners of an isometric box: x and y in tiles, z in pixels. */
export interface BoxBounds {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
}

/** A pointed leaf that is folded along the middle. Points are x and y in tiles, z in pixels. */
export interface LeafShape {
  stem: Point3D;
  tip: Point3D;
  /** Width at the widest point, in tiles. */
  width: number;
}

/** One colour (shaded per face), or a separate colour for each visible face. */
export type Fill = string | { top: string; left: string; right: string };

export interface Sprite {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  /** Non-zero where the sprite has a pixel. Used to find out what was clicked. */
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

export interface Seat {
  furniture: Furniture;
  index: number;
}

export interface Look {
  skin: string;
  hair: string;
  /** Index in HAIR_STYLES. */
  style: number;
  shirt: string;
  pants: string;
}

/** What a character does when it arrives. */
export interface Goal {
  seat?: Seat;
  onArrive?: () => void;
}

export interface Character {
  kind: 'avatar' | 'vacuum';
  name: string;
  x: number;
  y: number;
  /** The tile being stepped onto, if walking. */
  nextTile: Point | null;
  /** How far along the current step is, from 0 to 1. */
  stepProgress: number;
  stepDuration: number;
  /** Seconds per straight step. Diagonal steps take longer. */
  baseStepDuration: number;
  path: Point[];
  goal: Goal | null;
  /** 0-7, in steps of 45 degrees: 0 = +x, 2 = +y, 4 = -x, 6 = -y. */
  facing: number;
  seat: Seat | null;
  gesture: 'wave' | 'dance' | null;
  waveUntil: number;
  animationTime: number;
  /** Seconds until a bot decides what to do next. */
  thinkDelay: number;
  isPlayer?: boolean;
  role?: 'bartender' | 'customer';
  /** Avatars have a look. The vacuum does not. */
  look?: Look;
  lastDirection?: Vector;
}
