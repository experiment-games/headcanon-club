import { fillIn, texts } from '../languages/texts';
import { isPlaying, play } from '../play/playState';
import { stopActivity } from '../play/runActivity';
import {
  BUILDING,
  countPlayTime,
  findWarning,
  getSecondsLeft,
  LOOKING_AROUND,
  restorePlayTime,
  savePlayTime,
} from '../playTime';
import { saveGame } from '../save';
import { player } from '../world/characters';
import { setMusic } from '../world/music';
import { room } from '../world/state';
import { showBigCard } from './bigCard';
import { createIcon, getElement } from './elements';
import { createLookPicture, drawLookPicture } from './lookPicture';
import { createButton, createText, isDialogOpen } from './dialog';
import { openParentScreen } from './parentScreen';
import { setMode } from './sidePanel';
import { uiState } from './uiState';

// Ends the day for a child whose parents chose how long they can play. They hear it in time, can finish what they are
// doing, and lose nothing.

/** How long the time goes on for who does nothing, such as when the game is left open. */
const IDLE_SECONDS = 120;

/** How long a child can go on with what they are playing when their time is up. Some games have no end. */
const FINISH_SECONDS = 180;

/** The browser can skip frames, for example while another tab is open. */
const LONGEST_FRAME_SECONDS = 1;

const closedScreen = getElement('closedScreen');

let lastInputAt = 0;

/** The last warning that the child had, so that each comes once. */
let shownWarning: number | null = null;

function isInUse(): boolean {
  const isIdle = performance.now() - lastInputAt > IDLE_SECONDS * 1000;

  return !isIdle && closedScreen.hidden && !isDialogOpen() && !uiState.isEditing;
}

function getDoing(): string {
  return play.activity?.id ?? (uiState.mode === 'build' ? BUILDING : LOOKING_AROUND);
}

function warn(secondsLeft: number | null): void {
  const warning = findWarning(secondsLeft);

  if (warning !== null && warning !== shownWarning) {
    const minutes = document.createElement('span');
    minutes.textContent = fillIn(texts.menus.minutes, { minutes: Math.max(1, Math.ceil(secondsLeft! / 60)) });
    showBigCard({
      picture: createIcon('bell'),
      title: texts.menus.almostTimeToGo,
      name: texts.menus.finishFirst,
      extra: minutes,
    });
  }

  shownWarning = warning;
}

function closeClub(): void {
  stopActivity();

  // Puts back a piece that the child was moving.
  setMode(null);

  if (room.musicOn) {
    setMusic(false);
  }

  saveGame();
  savePlayTime();

  const picture = createLookPicture('tall');
  drawLookPicture(picture, player.look, 'body');
  const card = document.createElement('div');
  card.className = 'card';
  card.append(
    picture,
    createText('h2', texts.menus.timeIsUp),
    createText('p', texts.menus.everythingIsSaved),
    createButton(texts.menus.forParents, () => openParentScreen('time')),
  );
  closedScreen.replaceChildren(card);
  closedScreen.hidden = false;
}

function openClub(): void {
  closedScreen.hidden = true;
  closedScreen.replaceChildren();
  lastInputAt = performance.now();
}

/** Counts the time, and closes the club when it is up. Returns whether it is closed. Called every frame. */
export function updateClosingTime(seconds: number): boolean {
  if (isInUse()) {
    countPlayTime(Math.min(LONGEST_FRAME_SECONDS, seconds), getDoing());
  }

  const secondsLeft = getSecondsLeft();
  const canFinish = isPlaying() && secondsLeft !== null && secondsLeft > -FINISH_SECONDS;

  if (secondsLeft === null || secondsLeft > 0 || canFinish) {
    if (!closedScreen.hidden) {
      openClub();
    }

    warn(secondsLeft);

    return false;
  }

  if (closedScreen.hidden) {
    closeClub();
  }

  return true;
}

export function setUpClosingTime(): void {
  restorePlayTime();

  for (const type of ['pointerdown', 'pointermove', 'keydown']) {
    addEventListener(type, () => (lastInputAt = performance.now()), { capture: true, passive: true });
  }

  addEventListener('pagehide', savePlayTime);
}
