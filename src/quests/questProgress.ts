import { setClue } from '../chat/parrots';
import { CATALOGUE } from '../furniture/catalogue';
import { getModelHeight } from '../furniture/model';
import { keepSpell } from '../magic/enchantments';
import type { Marker } from '../play/activity';
import { giveCoins } from '../play/completeTask';
import { isPlaying, play } from '../play/playState';
import { saveGame } from '../save';
import type { Character, Furniture } from '../types';
import { findGuest } from '../world/characters';
import { clock, room } from '../world/state';
import { takeDeeds } from './deeds';
import { type Quest, type QuestStep, type StepTarget } from './quest';
import { listQuests, QUESTS } from './questList';

// How far the player is in every quest. All that were started go on by themselves, so there is nothing to switch between.

/** How high above the floor the marker of a piece floats at least, and how far above something taller. In pixels. */
const MARKER_HEIGHT = 50;
const MARKER_DISTANCE = 6;

/** The last quest in which something happened, and when, so that it can be shown for a moment. */
export const news = { quest: null as Quest | null, at: 0 };

export function isStarted({ id }: Quest): boolean {
  return play.quests[id] !== undefined;
}

export function countDoneSteps({ id, steps }: Quest): number {
  return Math.min(play.quests[id] ?? 0, steps.length);
}

/** What the player can do now. Null for a quest that wasn't started, or that is finished. */
export function getCurrentStep(quest: Quest): QuestStep | null {
  return isStarted(quest) ? (quest.steps[countDoneSteps(quest)] ?? null) : null;
}

export function isFinished(quest: Quest): boolean {
  return countDoneSteps(quest) === quest.steps.length;
}

function listCurrentSteps(): QuestStep[] {
  return listQuests().flatMap((quest) => getCurrentStep(quest) ?? []);
}

function announce(quest: Quest): void {
  Object.assign(news, { quest, at: clock.now });
}

export function startQuest(quest: Quest): void {
  if (!isStarted(quest)) {
    play.quests[quest.id] = 0;
    announce(quest);
    saveGame();
  }
}

function finishStep(quest: Quest): void {
  play.quests[quest.id] = countDoneSteps(quest) + 1;
  announce(quest);
  giveCoins();
}

/** Lets someone answer when the player talks to them about a quest. Null if they have nothing special to say. */
export function talkAboutQuest({ name }: Character): string | null {
  for (const quest of listQuests()) {
    const talk = getCurrentStep(quest)?.talk;

    if (talk?.name === name) {
      finishStep(quest);

      return talk.reply;
    }
  }

  const newQuest = listQuests().find((quest) => quest.giver === name && quest.home === room && !isStarted(quest));

  if (!newQuest) {
    return null;
  }

  startQuest(newQuest);

  return newQuest.intro;
}

function findPiece(type: string): Furniture | undefined {
  return room.furniture.find((furniture) => furniture.type === type);
}

function findTarget(target: StepTarget): Character | Furniture | undefined {
  return 'name' in target ? findGuest(target.name) : findPiece(target.type);
}

/** Keeps the stray spells of quests in this room going. */
function castStraySpells(): void {
  for (const { room: home, target, straySpell } of listCurrentSteps()) {
    const piece = home === room && target && 'type' in target ? findPiece(target.type) : undefined;

    if (straySpell && piece) {
      keepSpell(straySpell, piece);
    }
  }
}

/** Tells parrots what they know about the quests that the player is doing, and nothing else. */
function giveClues(): void {
  for (const { target, clue } of QUESTS.flatMap(({ steps }) => steps)) {
    if (clue && target && 'type' in target) {
      setClue(target.type, null);
    }
  }

  for (const { target, clue } of listCurrentSteps()) {
    if (clue && target && 'type' in target) {
      setClue(target.type, clue);
    }
  }
}

/** Looks whether the player did what a quest asks for. Called every frame. */
export function updateQuests(): void {
  const deeds = takeDeeds();

  for (const quest of listQuests()) {
    const step = getCurrentStep(quest);

    if (step && [null, ...deeds].some((deed) => step.isDone(deed))) {
      finishStep(quest);
    }
  }

  castStraySpells();
  giveClues();
}

function getMarkerHeight(target: Character | Furniture): number {
  return 'type' in target
    ? Math.max(MARKER_HEIGHT, getModelHeight(CATALOGUE[target.type]) + MARKER_DISTANCE)
    : MARKER_HEIGHT;
}

/** Shows who needs help, and where the next step is. What the player plays goes first. */
export function listQuestMarkers(): Marker[] {
  if (isPlaying()) {
    return [];
  }

  const givers = listQuests()
    .filter((quest) => !isStarted(quest) && quest.home === room)
    .flatMap(({ giver }): Marker[] => {
      const target = findGuest(giver);

      return target ? [{ target, icon: 'quest', kind: 'wish', staysInPlace: true }] : [];
    });

  const steps = listCurrentSteps().flatMap(({ room: home, target, icon }): Marker[] => {
    const found = target && home === room ? findTarget(target) : undefined;

    return found ? [{ target: found, icon, kind: 'wish', height: getMarkerHeight(found) }] : [];
  });

  return [...givers, ...steps];
}
