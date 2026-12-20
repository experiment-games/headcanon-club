import type { Character } from '../types';
import { findGuest, findNearestBot, player, wave } from '../world/characters';
import type { BotLineKind } from './botLines';
import { showBotLine, showBubble } from './bubbles';
import { tellParrots } from './parrots';
import { PHRASES } from './suggest';

const KINDS_WITH_WAVE: BotLineKind[] = ['greeting', 'goodbye'];

/** Guests let some things pass, but never a question, or someone who says hello or asks them to stop. */
const KINDS_ALWAYS_SAID: BotLineKind[] = [...KINDS_WITH_WAVE, 'boundary'];
const REPLY_CHANCE = 0.5;

function reply(bot: Character, kind: BotLineKind): void {
  const hasWave = KINDS_WITH_WAVE.includes(kind);

  setTimeout(
    () => {
      showBotLine(bot, kind);

      if (hasWave) {
        wave(bot);
      }
    },
    hasWave ? 700 : 900,
  );
}

/** Says an approved phrase. Takes a phrase id, never text. */
export function playerSay(phraseId: string): void {
  const phrase = PHRASES.get(phraseId);

  if (!phrase) {
    return;
  }

  showBubble(player, phrase.text);
  tellParrots(phrase);
  const listener = phrase.listener && findGuest(phrase.listener.name);

  if (phrase.listener && listener) {
    reply(listener, phrase.listener.reply);

    return;
  }

  const bot = findNearestBot();
  const isExpected = phrase.isQuestion || KINDS_ALWAYS_SAID.includes(phrase.reply);

  if (bot && (isExpected || Math.random() < REPLY_CHANCE)) {
    reply(bot, phrase.reply);
  }
}
