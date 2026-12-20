import { beforeEach, describe, expect, it } from 'vitest';
import { EMPTY_SONG, type Song } from './songParts';
import { getPlayingSong, getSongAt, startWithSong, STEPS_PER_BAR, switchToSong } from './songSwitch';

const DRUMS: Song = { ...EMPTY_SONG, drums: 1 };
const BASS: Song = { ...DRUMS, bass: 2 };
const TUNE: Song = { ...BASS, tune: 3 };

beforeEach(() => startWithSong(DRUMS));

describe('changing a song while it plays', () => {
  it('waits for the next bar', () => {
    switchToSong(BASS);

    for (let step = 5; step < STEPS_PER_BAR; step++) {
      expect(getSongAt(step)).toBe(DRUMS);
    }

    expect(getSongAt(STEPS_PER_BAR)).toBe(BASS);
    expect(getSongAt(STEPS_PER_BAR + 1)).toBe(BASS);
  });

  it('only plays the last of several changes in a bar', () => {
    switchToSong(BASS);
    switchToSong(TUNE);

    expect(getSongAt(3)).toBe(DRUMS);
    expect(getSongAt(0)).toBe(TUNE);
  });

  it('forgets a change that still waits when another song starts', () => {
    switchToSong(BASS);
    startWithSong(null);

    expect(getSongAt(0)).toBeNull();
    expect(getPlayingSong()).toBeNull();
  });
});
