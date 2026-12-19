import { COLOURS } from '../drawing/palette';

// What a football table looks like, in the room and from up close. Both teams have their goal on their left, as seen
// from their own side of the table.

/** The first team has its handles on the side of x = 0, and its goal at y = 0. */
export const FOOSBALL_COLOURS = [COLOURS.coral, '#5c8fd6'] as const;

export const FOOSBALL_FIELD = '#3f9a5a';
export const FOOSBALL_CASE = '#7a4630';
export const FOOSBALL_LINE = '#e9f5e4';
export const FOOSBALL_BALL = '#fffdf6';
export const FOOSBALL_ROD = '#c9cfe0';
export const FOOSBALL_SKIN = '#f6d7c0';

interface FoosballRod {
  team: 0 | 1;
  /** How far along the field it is, from 0 to 1. */
  position: number;
  /** Where its players are across the field, from 0 to 1. */
  players: number[];
}

export const FOOSBALL_RODS: FoosballRod[] = [
  { team: 0, position: 0.16, players: [0.5] },
  { team: 1, position: 0.38, players: [0.25, 0.75] },
  { team: 0, position: 0.62, players: [0.25, 0.75] },
  { team: 1, position: 0.84, players: [0.5] },
];
