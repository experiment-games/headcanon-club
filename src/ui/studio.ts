import { CATALOGUE } from '../furniture/catalogue';
import { walkToStation } from '../play/carrying';
import { isPlaying, play } from '../play/playState';
import { saveGame } from '../save';
import { EMPTY_SONG, isSilent, SONG_PART_IDS, SONG_PARTS, type SongPartId, VERSION_COUNT } from '../songParts';
import { playBlip, unlockAudio } from '../sound';
import type { Furniture } from '../types';
import { isStandingStill, player } from '../world/characters';
import { getPlayingSong } from '../songSwitch';
import { playChangedSong, setMusic, stopSilentSong } from '../world/music';
import { room } from '../world/state';
import { createIcon, getElement, setPressed } from './elements';
import { uiState } from './uiState';

// The player makes a song at the desk in the studio, out of ready-made parts. A change starts with the next bar, so that the
// song always goes on. From then on, every jukebox in their own rooms plays it too.

const studioBar = getElement('studioBar');

/** The colour of each version, so that a song can be recognised by its pattern. */
const VERSION_NAMES = ['one', 'two', 'three', 'four'];

const pads: { part: SongPartId; version: number; button: HTMLButtonElement }[] = [];

/** The desk that the player is at. */
let desk: Furniture | null = null;

/** Walks to the desk to make a song. Returns false if this piece is something else. */
export function goToStudioDesk(furniture: Furniture): boolean {
  if (!CATALOGUE[furniture.type].isStudioDesk || isPlaying()) {
    return false;
  }

  walkToStation(furniture, () => {
    desk = furniture;
    unlockAudio();

    if (play.song && !isSilent(play.song) && !room.musicOn) {
      setMusic(true);
    }
  });

  return true;
}

/** Puts a version in the song, or takes it out again. */
function pressPad(part: SongPartId, version: number): void {
  unlockAudio();
  const song = play.song ?? EMPTY_SONG;
  play.song = { ...song, [part]: song[part] === version ? 0 : version };
  playBlip(330 + version * 80, 0.05);
  playChangedSong();
  saveGame();
}

/** Puts the desk away when the player leaves it. Called every frame. */
export function updateStudio(): void {
  const isAway = !isStandingStill(player) || isPlaying() || uiState.mode !== null;

  if (desk && (isAway || !room.furniture.includes(desk))) {
    desk = null;
  }

  stopSilentSong();
  studioBar.hidden = desk === null;
  const playingSong = getPlayingSong();

  for (const { part, version, button } of pads) {
    const isChosen = play.song?.[part] === version;
    setPressed(button, isChosen);
    button.classList.toggle('waiting', isChosen && room.musicOn && playingSong?.[part] !== version);
  }
}

function createRow(part: SongPartId): HTMLElement {
  const { name, icon } = SONG_PARTS[part];
  const row = document.createElement('div');
  row.className = 'song-part';
  row.title = name;
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', name);
  row.append(createIcon(icon));

  for (let version = 1; version <= VERSION_COUNT; version++) {
    const button = document.createElement('button');
    button.className = `pad pad-${version}`;
    button.type = 'button';
    button.title = `${name} ${VERSION_NAMES[version - 1]}`;
    button.setAttribute('aria-label', button.title);
    button.onclick = () => pressPad(part, version);
    pads.push({ part, version, button });
    row.append(button);
  }

  return row;
}

export function setUpStudio(): void {
  studioBar.append(...SONG_PART_IDS.map(createRow));
}
