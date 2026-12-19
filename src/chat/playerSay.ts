import type { Character } from '../types';
import { findNearestBot, player, wave } from '../world/characters';
import type { BotLineKind } from './botLines';
import { showBotLine, showBubble } from './bubbles';
import { tellParrots } from './parrots';
import { PHRASES } from './suggest';

function replyWithWave(bot: Character, kind: BotLineKind): void {
  setTimeout(() => {
    showBotLine(bot, kind);
    wave(bot);
  }, 700);
}

function reply(bot: Character, kind: BotLineKind): void {
  setTimeout(() => showBotLine(bot, kind), 900);
}

/** Says an approved phrase. Takes a phrase id, never text. */
export function playerSay(phraseId: string): void {
  const phrase = PHRASES.get(phraseId);

  if (!phrase) {
    return;
  }

  showBubble(player, phrase.text);
  tellParrots(phrase);
  const bot = findNearestBot();

  if (!bot) {
    return;
  }

  if (phrase.topic === 'bye') {
    replyWithWave(bot, 'goodbye');
  } else if (phrase.text.endsWith('?')) {
    reply(bot, 'answer');
  } else if (phrase.topic === 'hello') {
    replyWithWave(bot, 'greeting');
  } else if (Math.random() < 0.5) {
    reply(bot, 'reaction');
  }
}
