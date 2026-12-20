import { beforeEach, describe, expect, it } from 'vitest';
import { CATALOGUE } from '../furniture/catalogue';
import { charm, removeCharm } from '../magic/charms';
import { castSpell, listActiveSpells, removeAllEnchantments, SPELL_SECONDS } from '../magic/enchantments';
import { createPlaySave, play, restorePlay } from '../play/playState';
import { startActivity, stopActivity } from '../play/runActivity';
import { THING_IDS } from '../things';
import { getCoins, pickUpThing, restoreWallet } from '../unlocks';
import { placeAt, player } from '../world/characters';
import { findPublicRoom, furnishPublicRooms } from '../world/publicRooms';
import { findPlace, isSurroundedBy } from '../world/findPlace';
import { goToRoom } from '../world/rooms';
import { castleHall, clock, clubhouse, grounds, room } from '../world/state';
import { noteDeed, takeDeeds } from './deeds';
import { findCharacter, type Quest, type QuestStep } from './quest';
import { QUESTS } from './questList';
import {
  countDoneSteps,
  getCurrentStep,
  isFinished,
  isStarted,
  listQuestMarkers,
  startQuest,
  talkAboutQuest,
  updateQuests,
} from './questProgress';

function findPiece(wantedType: string) {
  return room.furniture.find(({ type }) => type === wantedType)!;
}

function danceWith(name: string): void {
  const { x, y } = findCharacter(name)!;
  placeAt(player, { x, y });
  player.gesture = 'dance';
}

/** Does what a step asks for, in the way that the rest of the game does it. */
function perform(step: QuestStep): void {
  const { target, activity, talk, straySpell, clue } = step;
  goToRoom(step.room);

  if (activity) {
    noteDeed({ kind: 'task', activityId: activity.id });
  } else if (talk) {
    expect(talkAboutQuest(findCharacter(talk.name)!)).toBe(talk.reply);
  } else if (clue && target && 'type' in target) {
    noteDeed({ kind: 'parrot', furniture: findPiece(target.type) });
  } else if (straySpell && target && 'type' in target) {
    updateQuests();
    const furniture = findPiece(target.type);
    noteDeed({ kind: 'spell', spell: straySpell, furniture, isOn: castSpell(straySpell, furniture) });
  } else if (target && 'name' in target) {
    danceWith(target.name);
  } else if (target?.type === 'lever') {
    noteDeed({ kind: 'wire', from: findPiece('lever'), to: findPiece('chime') });
  } else if (!target) {
    placeAt(
      player,
      findPlace((tile) => isSurroundedBy('water', tile)),
    );
    player.isFlying = true;
  } else if (target.type === 'jukebox') {
    room.musicOn = true;
  } else if (target.type === 'cauldron') {
    charm(player, ['starDust']);
  } else {
    THING_IDS.filter((thing) => CATALOGUE[target.type].givesThing === thing).forEach(pickUpThing);
  }
}

function rest(): void {
  player.gesture = null;
  player.isFlying = false;
  clubhouse.musicOn = false;
  removeCharm(player);
}

beforeEach(() => {
  furnishPublicRooms();
  goToRoom(castleHall);
  stopActivity();
  goToRoom(grounds);
  rest();
  removeAllEnchantments();
  takeDeeds();
  restorePlay(undefined);
  restoreWallet();
});

describe.each(QUESTS)('$name', (quest: Quest) => {
  it('starts when the player talks to who asks for help', () => {
    goToRoom(quest.home);
    const giver = findCharacter(quest.giver)!;
    expect(listQuestMarkers()).toContainEqual(expect.objectContaining({ target: giver, icon: 'quest' }));

    expect(talkAboutQuest(giver)).toBe(quest.intro);
    expect(isStarted(quest)).toBe(true);
    expect(listQuestMarkers().some(({ target, icon }) => target === giver && icon === 'quest')).toBe(false);
  });

  it('can be done from start to finish, with one coin for every step', () => {
    startQuest(quest);

    quest.steps.forEach((step, i) => {
      expect(getCurrentStep(quest)).toBe(step);
      expect(isFinished(quest)).toBe(false);
      updateQuests();
      expect(countDoneSteps(quest)).toBe(i);

      perform(step);
      updateQuests();
      expect(countDoneSteps(quest), step.task).toBe(i + 1);
      expect(getCoins()).toBe(i + 1);
      rest();
    });

    expect(getCurrentStep(quest)).toBeNull();
    expect(isFinished(quest)).toBe(true);
    quest.steps.forEach((step) => step.talk ?? perform(step));
    updateQuests();
    expect(getCoins()).toBe(quest.steps.length);
  });

  it('only needs what is in a public room', () => {
    for (const { room: home, target } of quest.steps) {
      goToRoom(home);

      expect(findPublicRoom(home)).toBeDefined();
      expect(!target || ('name' in target ? findCharacter(target.name) : findPiece(target.type))).toBeTruthy();
    }
  });

  it('shows where the next step is, and gets out of the way while the player plays', () => {
    startQuest(quest);

    quest.steps.forEach((step, i) => {
      play.quests[quest.id] = i;
      goToRoom(step.room);
      const icons = listQuestMarkers().map(({ icon }) => icon);

      expect(icons.includes(step.icon)).toBe(step.target !== undefined);

      if (step.activity) {
        startActivity(step.activity);
        expect(listQuestMarkers()).toEqual([]);
        stopActivity();
      }
    });
  });
});

describe('a stray spell', () => {
  const quest = QUESTS.find(({ steps }) => steps.some(({ straySpell }) => straySpell))!;
  const stepIndex = quest.steps.findIndex(({ straySpell }) => straySpell);
  const { room: home, straySpell, target } = quest.steps[stepIndex];
  const getPiece = () => findPiece((target as { type: string }).type);

  it('never wears off, until the player casts the same spell', () => {
    goToRoom(home);
    play.quests[quest.id] = stepIndex;

    for (let i = 0; i < 5; i++) {
      updateQuests();
      clock.now += SPELL_SECONDS * 0.9;
    }

    updateQuests();
    expect(listActiveSpells(getPiece()).map(({ spell }) => spell)).toEqual([straySpell]);

    noteDeed({ kind: 'spell', spell: 'glow', furniture: getPiece(), isOn: castSpell('glow', getPiece()) });
    updateQuests();
    expect(countDoneSteps(quest)).toBe(stepIndex);

    perform(quest.steps[stepIndex]);
    updateQuests();
    clock.now += SPELL_SECONDS;
    updateQuests();
    expect(countDoneSteps(quest)).toBe(stepIndex + 1);
    expect(listActiveSpells(getPiece())).toEqual([]);
  });

  it('is only there once the quest gets to it', () => {
    goToRoom(home);
    updateQuests();

    expect(listActiveSpells(getPiece())).toEqual([]);
  });
});

describe('progress', () => {
  it('is saved, also for several quests at once', () => {
    QUESTS.forEach((quest, i) => {
      play.quests[quest.id] = i;
    });
    restorePlay(JSON.parse(JSON.stringify(createPlaySave())));

    expect(QUESTS.map(countDoneSteps)).toEqual(QUESTS.map((_quest, i) => i));
  });

  it('never goes past the last step', () => {
    restorePlay({ done: {}, rows: {}, quests: { [QUESTS[0].id]: 99 }, collecting: {}, song: null });

    expect(countDoneSteps(QUESTS[0])).toBe(QUESTS[0].steps.length);
    expect(getCurrentStep(QUESTS[0])).toBeNull();
  });
});
