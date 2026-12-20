import { texts } from './languages/texts';
import type { IconName } from './drawing/icons';

// What a player can make a song out of. Every part has a few ready-made versions that all sound good together, so a song is
// only a few numbers.

/** In the order in which the studio shows them. */
export const SONG_PARTS = {
  drums: { name: texts.songParts.drums, icon: 'drum' },
  bass: { name: texts.songParts.bass, icon: 'bassGuitar' },
  chords: { name: texts.songParts.chords, icon: 'piano' },
  tune: { name: texts.songParts.tune, icon: 'note' },
} satisfies Record<string, { name: string; icon: IconName }>;

export type SongPartId = keyof typeof SONG_PARTS;

export const SONG_PART_IDS = Object.keys(SONG_PARTS) as SongPartId[];

/** Which version of every part is in a song. They are numbered from 1, and 0 leaves the part out. */
export type Song = Record<SongPartId, number>;

/** How many versions there are of every part. */
export const VERSION_COUNT = 4;

export const EMPTY_SONG: Song = { drums: 0, bass: 0, chords: 0, tune: 0 };

export function isSilent(song: Song): boolean {
  return SONG_PART_IDS.every((part) => song[part] === 0);
}

export function isValidSong(song: Song | null | undefined): song is Song {
  return SONG_PART_IDS.every(
    (part) => Number.isInteger(song?.[part]) && song![part] >= 0 && song![part] <= VERSION_COUNT,
  );
}

/** The steps of a bar on which each drum plays. A bar has 16 of them. */
interface Beat {
  kick: number[];
  snare: number[];
  hat: number[];
}

export const BEATS: Beat[] = [
  { kick: [0, 4, 8, 12], snare: [4, 12], hat: [2, 6, 10, 14] },
  { kick: [0, 7, 10], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14] },
  { kick: [0, 3, 6, 10], snare: [8], hat: [2, 5, 7, 11, 13, 15] },
  { kick: [0, 8], snare: [4, 7, 12, 15], hat: [0, 1, 2, 4, 6, 8, 9, 10, 12, 14] },
];

/** The steps of a bar on which the bass plays, and how many semitones above the root. */
export const BASS_LINES: [step: number, interval: number][][] = [
  [
    [0, 0],
    [3, 0],
    [6, 0],
    [8, 0],
    [11, 0],
    [14, 0],
  ],
  [
    [0, 0],
    [2, 12],
    [4, 0],
    [6, 12],
    [8, 0],
    [10, 12],
    [12, 0],
    [14, 12],
  ],
  [
    [0, 0],
    [6, 7],
    [8, 12],
    [12, 7],
  ],
  [
    [0, 0],
    [4, 0],
    [7, 7],
    [10, 5],
    [12, 7],
  ],
];

/** The steps of a bar on which the chords play, and how long they sound, in steps. */
export const CHORD_RHYTHMS: { steps: number[]; length: number; isBroken: boolean }[] = [
  { steps: [0], length: 15, isBroken: false },
  { steps: [2, 6, 10, 14], length: 1.5, isBroken: false },
  { steps: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], length: 1.4, isBroken: true },
  { steps: [0, 3, 6, 12], length: 2.5, isBroken: false },
];

/** Four bars of eight notes each, in semitones above A. A dot is a rest. */
const TUNE_NOTES = [
  '0 3 7 3 10 7 3 7 | 8 7 3 . 0 . 3 . | 3 7 10 7 12 10 7 3 | 2 5 10 . 5 . 2 .',
  '12 . . 10 . 7 . 10 | 8 . . 7 . 3 . 0 | 3 . . 7 . 10 . 7 | 5 . . 2 . 5 . .',
  '. 7 . 7 10 . 7 . | . 8 . 8 12 . 8 . | . 7 . 7 10 . 15 . | . 10 . 10 14 . 10 .',
  '0 . 12 . 7 . 10 12 | 0 . 12 . 8 . 7 3 | 3 . 15 . 10 . 7 10 | 2 . 14 . 10 5 2 .',
];

export const TUNES: (number | null)[][] = TUNE_NOTES.map((notes) =>
  notes.split(/[ |]+/).map((note) => (note === '.' ? null : Number(note))),
);
