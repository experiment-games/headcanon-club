import { play } from '../play/playState';
import { isSilent } from '../songParts';
import { changeSong, startJukebox, stopJukebox } from '../sound';
import { getPlayingSong } from '../songSwitch';
import { musicStudio, ownRooms, room } from './state';

/** Whether the song of the player can be heard here, and not only the one that every jukebox knows. */
function playsOwnSong(): boolean {
  return play.song !== null && !isSilent(play.song) && (room === musicStudio || ownRooms.includes(room));
}

/** Switches the music in the current room on or off. */
export function setMusic(isOn: boolean): void {
  room.musicOn = isOn;

  if (isOn) {
    startJukebox(playsOwnSong() ? play.song : null);
  } else {
    stopJukebox();
  }

  for (const character of room.characters) {
    if (character.isPlayer) {
      continue;
    }

    // Have the guests notice the music soon.
    if (isOn && character.kind === 'avatar' && !character.role) {
      character.thinkDelay = Math.min(character.thinkDelay, 0.4 + Math.random() * 2.5);
    }

    if (!isOn && character.gesture === 'dance') {
      character.gesture = null;
    }
  }
}

/** Plays the song of the player as it is now. One that plays already goes on, and changes from the next bar. */
export function playChangedSong(): void {
  if (!play.song) {
    return;
  }

  if (room.musicOn && getPlayingSong()) {
    changeSong(play.song);
  } else if (!isSilent(play.song)) {
    setMusic(true);
  }
}

/** Ends the music once there is nothing left of the song that plays. */
export function stopSilentSong(): void {
  const song = getPlayingSong();

  if (room.musicOn && song && isSilent(song)) {
    setMusic(false);
  }
}
