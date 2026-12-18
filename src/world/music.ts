import { startJukebox, stopJukebox } from '../sound';
import { room } from './state';

/** Switches the music in the current room on or off. */
export function setMusic(isOn: boolean): void {
  room.musicOn = isOn;

  if (isOn) {
    startJukebox();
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
