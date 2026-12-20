import { CATALOGUE } from '../furniture/catalogue';
import { getMiddle } from '../furniture/middle';
import { texts } from '../languages/texts';
import { play } from '../play/playState';
import { noteDeed } from '../quests/deeds';
import { pickRandom } from '../random';
import type { Furniture } from '../types';
import { player } from '../world/characters';
import { clock, room } from '../world/state';
import { BOT_LINES, type BotLineKind } from './botLines';
import { showPieceBubble } from './bubbles';
import type { Phrase } from './suggest';

// Parrots say again what the player said. It is always a whole approved phrase with a squawk behind it, because a part
// of one could mean something else.

/** How close the player has to be for a parrot to hear them, in tiles. */
const HEARING_DISTANCE = 7;

/** A guest may answer first. With more parrots, they go one after the other. */
const THINKING_SECONDS = 1.9;
const SECONDS_BETWEEN_PARROTS = 0.7;
const MAXIMUM_PARROTS = 3;

/** The state of the furniture while its parrot talks, and how long that takes. */
const TALKING = 1;
const TALKING_SECONDS = 1.7;

/** Being kind and asking someone to stop is for people. From a parrot, it could sound like making fun of them. */
const SILENT_TOPIC = 'kind';

/** The same goes for someone who says no, made a mistake or doesn't understand something. */
const SILENT_REPLIES: BotLineKind[] = ['boundary', 'comfort'];

/** What parrots still have to say. */
let plans: { parrot: Furniture; text: string; at: number }[] = [];

/** Until when every parrot talks. */
const talkingUntil = new Map<Furniture, number>();

let lastPhrase: Phrase | null = null;

/** What a kind of parrot says instead of anything else, by its key in the catalogue. */
const clues = new Map<string, string>();

/** Gives the parrots of an item something to tell, for a quest, or takes that away again. */
export function setClue(type: string, clue: string | null): void {
  if (clue === null) {
    clues.delete(type);
  } else {
    clues.set(type, clue);
  }
}

function listParrots(): Furniture[] {
  return room.furniture.filter(({ type }) => CATALOGUE[type].parrot);
}

function getDistance(parrot: Furniture): number {
  const { x, y } = getMiddle(parrot);

  return Math.hypot(x - player.x, y - player.y);
}

function addSquawk({ text }: Phrase): string {
  return `${text} ${pickRandom(texts.squawks)}`;
}

function talk(parrot: Furniture, text: string): void {
  const { parrot: speaker } = CATALOGUE[parrot.type];

  if (speaker) {
    parrot.state = TALKING;
    talkingUntil.set(parrot, clock.now + TALKING_SECONDS);
    showPieceBubble(parrot, speaker, clues.get(parrot.type) ?? text);
    noteDeed({ kind: 'parrot', furniture: parrot });
  }
}

/** Lets the parrots around the player hear a phrase. They only remember the last one. */
export function tellParrots(phrase: Phrase): void {
  plans = [];

  if (phrase.topic === SILENT_TOPIC || SILENT_REPLIES.includes(phrase.reply)) {
    lastPhrase = null;

    return;
  }

  lastPhrase = phrase;

  // Nobody sees them behind the close-up of a game.
  if (play.activity?.getCloseUp?.()) {
    return;
  }

  plans = listParrots()
    .filter((parrot) => getDistance(parrot) <= HEARING_DISTANCE)
    .sort((first, second) => getDistance(first) - getDistance(second))
    .slice(0, MAXIMUM_PARROTS)
    .map((parrot, i) => ({
      parrot,
      text: addSquawk(phrase),
      at: clock.now + THINKING_SECONDS + i * SECONDS_BETWEEN_PARROTS,
    }));
}

/** Has a parrot talk right away: it says the last phrase again, or something of its own. */
export function askParrot(parrot: Furniture): void {
  plans = plans.filter((plan) => plan.parrot !== parrot);
  talk(parrot, lastPhrase ? addSquawk(lastPhrase) : pickRandom(BOT_LINES.parrot));
}

/** Lets parrots talk when it is their turn, and close their beak after it. Called every frame. */
export function updateParrots(): void {
  const duePlans = plans.filter(({ at }) => clock.now >= at);
  plans = plans.filter((plan) => !duePlans.includes(plan));

  // The player may have left the room, or put the parrot away.
  for (const { parrot, text } of duePlans.filter((plan) => room.furniture.includes(plan.parrot))) {
    talk(parrot, text);
  }

  for (const parrot of listParrots()) {
    if (parrot.state === TALKING && clock.now >= (talkingUntil.get(parrot) ?? 0)) {
      parrot.state = 0;
      talkingUntil.delete(parrot);
    }
  }
}
