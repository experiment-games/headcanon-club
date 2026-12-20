import { ENGLISH, texts } from '../languages/texts';
import { pickRandom } from '../random';
import { isSaidInClub } from '../themeChoices';

/** What a new player hears first, in this order. */
export const WELCOME_LINES = texts.welcome;

/**
 * Things bots say. "{name}" becomes the name of the player. Guests can't join a game or do what they are asked, so they never
 * say that they will. A reply has to make sense after every phrase that gets its kind, see phrases.ts. Whoever asks for help
 * may have a real problem, which guests can't do anything about.
 */
export const BOT_LINES = texts.guests;

export type BotLineKind = keyof typeof BOT_LINES;

function isAbout(line: string, name: string): boolean {
  return line.split(/\W+/).includes(name);
}

/** Picks something to say that is about what is in the club, and not about whoever says it. */
export function pickBotLine(kind: BotLineKind, speakerName?: string): string {
  // The English lines tell what the others are about, because those are in the same order.
  const englishLines = ENGLISH.guests[kind];
  const lines = BOT_LINES[kind].filter(
    (_line, i) =>
      isSaidInClub(englishLines[i]) && (speakerName === undefined || !isAbout(englishLines[i], speakerName)),
  );

  return pickRandom(lines.length ? lines : BOT_LINES[kind]);
}
