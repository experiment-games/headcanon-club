import { showBotLine } from '../chat/bubbles';
import { texts } from '../languages/texts';
import { showEffect } from '../play/effects';
import type { Quest } from '../quests/quest';
import { pickRandom } from '../random';
import { throwConfetti } from '../rendering/confetti';
import { playFanfare } from '../sound';
import type { Character } from '../types';
import { raiseArms } from '../world/characters';
import { room } from '../world/state';
import { showBigCard } from './bigCard';
import { createIcon } from './elements';

// The small party when a quest is finished. It only shows that for a moment, and the story stays in the Play menu.

const CHEER_SECONDS = 2.4;

/** Whoever was asked to help says something first. */
const CHEER_DELAY = 2200;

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

export function celebrate(quest: Quest, progress: HTMLElement, onOpen: () => void): void {
  showBigCard({
    picture: createIcon(quest.icon),
    title: texts.menus.questDone,
    name: quest.name,
    extra: progress,
    action: { label: texts.menus.readTheStory, run: onOpen },
  });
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
