import { showBotLine } from '../chat/bubbles';
import { showEffect } from '../play/effects';
import type { Quest } from '../quests/quest';
import { pickRandom } from '../random';
import { throwConfetti } from '../rendering/confetti';
import { playFanfare } from '../sound';
import type { Character } from '../types';
import { raiseArms } from '../world/characters';
import { clock, room } from '../world/state';
import { createIcon, getElement } from './elements';

// The small party when a quest is finished. It only shows that for a moment, and the story stays in the Play menu.

const CARD_SECONDS = 7;
const CHEER_SECONDS = 2.4;

/** Whoever was asked to help says something first. */
const CHEER_DELAY = 2200;

const questDone = getElement('questDone');

let cardUntil = 0;

/** Everyone cheers, but someone who dances goes on with that. */
function cheer(character: Character): void {
  if (character.kind === 'avatar') {
    showEffect(character, 'star');

    if (character.gesture !== 'dance' && !character.isFlying) {
      raiseArms(character, CHEER_SECONDS);
    }
  } else {
    showEffect(character, 'heart');
  }
}

function createCard(quest: Quest, progress: HTMLElement, onOpen: () => void): HTMLElement {
  const title = document.createElement('b');
  title.textContent = 'Quest done!';

  const name = document.createElement('span');
  name.textContent = quest.name;

  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'card';
  card.title = 'Read the story';
  card.append(createIcon(quest.icon), title, name, progress);

  card.onclick = () => {
    cardUntil = 0;
    onOpen();
  };

  return card;
}

export function celebrate(quest: Quest, progress: HTMLElement, onOpen: () => void): void {
  cardUntil = clock.now + CARD_SECONDS;
  questDone.replaceChildren(createCard(quest, progress, onOpen));
  throwConfetti();
  playFanfare();
  room.characters.forEach(cheer);

  setTimeout(() => {
    const guests = room.characters.filter(({ kind, isPlayer }) => kind === 'avatar' && !isPlayer);

    if (guests.length) {
      showBotLine(pickRandom(guests), 'cheer');
    }
  }, CHEER_DELAY);
}

/** Called every frame. */
export function updateCelebration(): void {
  questDone.hidden = clock.now >= cardUntil;
}
