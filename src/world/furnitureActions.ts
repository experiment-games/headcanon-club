import { CATALOGUE } from '../furniture/catalogue';
import { playBlip, startJukebox, stopJukebox } from '../sound';
import type { Furniture } from '../types';
import { characters, room } from './state';

export function setMusic(isOn: boolean): void {
  room.musicOn = isOn;

  if (isOn) {
    startJukebox();
  } else {
    stopJukebox();
  }

  for (const character of characters) {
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

/** Does what this piece does when clicked. Returns false if that is nothing. */
export function activateFurniture(furniture: Furniture): boolean {
  switch (CATALOGUE[furniture.type].action) {
    case 'toggleLamp':
      furniture.state = furniture.state ? 0 : 1;
      playBlip(furniture.state ? 880 : 440);

      return true;

    case 'toggleMusic':
      setMusic(!room.musicOn);

      return true;

    default:
      return false;
  }
}
