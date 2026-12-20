import type { IconName } from '../drawing/icons';
import { getCharm } from '../magic/charms';
import type { IngredientId } from '../magic/ingredients';
import type { SpellId } from '../magic/spells';
import type { Activity } from '../play/activity';
import { type ThingId, THINGS } from '../things';
import type { Character, Room } from '../types';
import { hasThing } from '../unlocks';
import { player } from '../world/characters';
import { room } from '../world/state';
import type { Deed } from './deeds';

/** Read the rules on quests in CONVENTIONS.md before adding one. */
export interface Quest {
  /** Progress is saved by id, so don't rename it. */
  id: string;
  name: string;
  icon: IconName;
  /** The name of the guest who asks for help, and the public room where they are. */
  giver: string;
  home: Room;
  /** What the guest says. It is also the start of the story. */
  intro: string;
  steps: QuestStep[];
}

/** What a step is about in its room: someone, by name, or a piece, by its key in the catalogue. */
export type StepTarget = { name: string } | { type: string };

/** Something that the game can notice. */
export interface QuestAction {
  room: Room;
  target?: StepTarget;
  /** Starts right away when the player goes to this step. One finished task is enough. */
  activity?: Activity;
  /** The name of the guest to talk to, and what they say then. */
  talk?: { name: string; reply: string };
  /** A spell on the target that doesn't wear off, until the player casts the same one. Only they can see it. */
  straySpell?: SpellId;
  /** What the parrot in the target says until this step is done, instead of repeating the player. */
  clue?: string;
  /** Looked at every frame, and once more for everything that the player does. */
  isDone: (deed: Deed | null) => boolean;
}

export interface QuestStep extends QuestAction {
  icon: IconName;
  /** What to do, in a few words. */
  task: string;
  /** What happened, for the story. The player only reads it once it is done. */
  story: string;
}

/** How close to someone the player dances with them, in tiles. */
const DANCE_DISTANCE = 3.5;

export function findCharacter(name: string): Character | undefined {
  return room.characters.find((character) => character.name === name);
}

export function talkWith(name: string, home: Room, reply: string): QuestAction {
  return { room: home, target: { name }, talk: { name, reply }, isDone: () => false };
}

/** Done at once for someone who has it already. */
export function pickUp(thing: ThingId, home: Room, type: string): QuestAction & { icon: IconName } {
  return { icon: THINGS[thing].icon, room: home, target: { type }, isDone: () => hasThing(thing) };
}

export function finishTask(activity: Activity): QuestAction {
  return {
    room: activity.home,
    activity,
    isDone: (deed) => deed?.kind === 'task' && deed.activityId === activity.id,
  };
}

export function endSpell(spell: SpellId, type: string, home: Room): QuestAction {
  return {
    room: home,
    target: { type },
    straySpell: spell,
    isDone: (deed) =>
      deed?.kind === 'spell' && deed.spell === spell && !deed.isOn && deed.furniture.type === type && room === home,
  };
}

/** Gets a parrot to talk, in any way: by asking it, or by saying something close to it. */
export function askParrot(type: string, home: Room, clue: string): QuestAction {
  return {
    room: home,
    target: { type },
    clue,
    isDone: (deed) => deed?.kind === 'parrot' && deed.furniture.type === type && room === home,
  };
}

/** Puts a wire between two pieces, in any room. */
export function connectThings(home: Room, type: string): QuestAction {
  return { room: home, target: { type }, isDone: (deed) => deed?.kind === 'wire' };
}

export function danceWith(name: string, home: Room): QuestAction {
  return {
    room: home,
    target: { name },
    isDone() {
      const partner = room === home ? findCharacter(name) : undefined;
      const distance = partner ? Math.hypot(partner.x - player.x, partner.y - player.y) : Infinity;

      return player.gesture === 'dance' && distance < DANCE_DISTANCE;
    },
  };
}

export function brewWith(ingredient: IngredientId, home: Room): QuestAction {
  return {
    room: home,
    target: { type: 'cauldron' },
    isDone: () => getCharm(player)?.ingredients.has(ingredient) ?? false,
  };
}
