import { texts } from '../languages/texts';

export const COLOURS = {
  wood: '#b9733f',
  darkWood: '#8a5230',
  cream: '#f1e3c8',
  teal: '#2fa59a',
  coral: '#ee6a5b',
  mustard: '#e8b23a',
  navy: '#2f376b',
  plum: '#74447f',
  leaf: '#3f9a5a',
  lightLeaf: '#6cc873',
  pot: '#d0683f',
  metal: '#8d96b3',
  dark: '#2a2740',
};

/** What the greenhouse is made of, both outside and inside. */
export const GLASSHOUSE = { frame: '#fffdf6', brick: '#d4744e', glass: '#cdeef5', door: COLOURS.leaf };

export const BASKETBALL = '#ee8a3c';
export const BASKETBALL_SEAM = '#7a3d1c';

export interface FloorStyle {
  name: string;
  oddTile: string;
  evenTile: string;
  line: string;
  seam?: string;
}

export interface WallStyle {
  name: string;
  colour: string;
  panelling: string;
  trim: string;
  /** Without this, it has wallpaper and panelling. Glass stands on low bricks, and shows the land outside. */
  material?: 'stone' | 'glass';
}

export const FLOORS: FloorStyle[] = [
  { name: texts.floors.oak, oddTile: '#d09a5e', evenTile: '#c78f54', line: '#a8713d', seam: '#b47d47' },
  { name: texts.floors.checker, oddTile: '#efe4cc', evenTile: '#3f4470', line: '#2c2f52' },
  { name: texts.floors.mint, oddTile: '#bfe6d3', evenTile: '#b0dbc6', line: '#8fc2ab' },
  { name: texts.floors.slate, oddTile: '#5d6588', evenTile: '#555c7e', line: '#434a69' },
  { name: texts.floors.walnut, oddTile: '#85563a', evenTile: '#7b4e34', line: '#5f3a25', seam: '#6b432c' },
  { name: texts.floors.rose, oddTile: '#f0bcc4', evenTile: '#e8adb7', line: '#cb8a97' },
  { name: texts.floors.sky, oddTile: '#a9d3ee', evenTile: '#99c7e6', line: '#78a8ca' },
  { name: texts.floors.sand, oddTile: '#ecd9ae', evenTile: '#e3cd9d', line: '#c6ac78' },
  { name: texts.floors.stone, oddTile: '#8e8aa8', evenTile: '#85819f', line: '#6c6887' },
];

export const WALLS: WallStyle[] = [
  { name: texts.walls.teal, colour: '#3f8f96', panelling: '#f1e3c8', trim: '#fff6e4' },
  { name: texts.walls.plum, colour: '#8a5a8c', panelling: '#f3dfd0', trim: '#fff3e6' },
  { name: texts.walls.ink, colour: '#3b4577', panelling: '#c9cfe8', trim: '#eef0fb' },
  { name: texts.walls.blush, colour: '#eeae9f', panelling: '#fbf0e0', trim: '#ffffff' },
  { name: texts.walls.sunny, colour: '#e9bd55', panelling: '#fbf0e0', trim: '#fff8e6' },
  { name: texts.walls.sky, colour: '#7db8dd', panelling: '#f2f5fb', trim: '#ffffff' },
  { name: texts.walls.moss, colour: '#7c9c63', panelling: '#f0e7cf', trim: '#fffbee' },
  { name: texts.walls.cloud, colour: '#cfcde0', panelling: '#f7f5fb', trim: '#ffffff' },
  { name: texts.walls.stone, colour: '#9d97b5', panelling: '#9d97b5', trim: '#c3bed6', material: 'stone' },
  {
    name: texts.walls.glass,
    colour: GLASSHOUSE.glass,
    panelling: GLASSHOUSE.brick,
    trim: GLASSHOUSE.frame,
    material: 'glass',
  },
];

export const DANCE_COLOURS = ['#ff5fa2', '#ffc94d', '#4fd1b8', '#7b6cf6', '#5ec8ff'];
