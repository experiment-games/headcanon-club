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
}

export const FLOORS: FloorStyle[] = [
  { name: 'Oak', oddTile: '#d09a5e', evenTile: '#c78f54', line: '#a8713d', seam: '#b47d47' },
  { name: 'Checker', oddTile: '#efe4cc', evenTile: '#3f4470', line: '#2c2f52' },
  { name: 'Mint', oddTile: '#bfe6d3', evenTile: '#b0dbc6', line: '#8fc2ab' },
  { name: 'Slate', oddTile: '#5d6588', evenTile: '#555c7e', line: '#434a69' },
];

export const WALLS: WallStyle[] = [
  { name: 'Teal', colour: '#3f8f96', panelling: '#f1e3c8', trim: '#fff6e4' },
  { name: 'Plum', colour: '#8a5a8c', panelling: '#f3dfd0', trim: '#fff3e6' },
  { name: 'Ink', colour: '#3b4577', panelling: '#c9cfe8', trim: '#eef0fb' },
  { name: 'Blush', colour: '#eeae9f', panelling: '#fbf0e0', trim: '#ffffff' },
];

export const DANCE_COLOURS = ['#ff5fa2', '#ffc94d', '#4fd1b8', '#7b6cf6', '#5ec8ff'];
