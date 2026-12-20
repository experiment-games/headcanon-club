import type { Song } from './songParts';

// Which song plays. A song that changes while it plays goes on as it was until the next bar, because every part fits with
// all others there. So it never stumbles, however fast someone tries things out.

export const STEPS_PER_BAR = 16;

/** Null is the song that every jukebox knows. */
let playing: Song | null = null;

/** What plays from the next bar. Undefined if nothing changes. */
let waiting: Song | null | undefined;

export function getPlayingSong(): Song | null {
  return playing;
}

/** Starts with a song right away. */
export function startWithSong(song: Song | null): void {
  playing = song;
  waiting = undefined;
}

/** Goes on with another song from the next bar. */
export function switchToSong(song: Song | null): void {
  waiting = song;
}

/** Gets what to play at a step, which is where a song that waits for its turn can start. */
export function getSongAt(step: number): Song | null {
  if (waiting !== undefined && step % STEPS_PER_BAR === 0) {
    startWithSong(waiting);
  }

  return playing;
}
