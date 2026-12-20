import { showBubble } from '../chat/bubbles';
import { fillIn, texts } from '../languages/texts';
import { isChallenge } from '../play/challenge';
import { type Quest, type QuestStep } from '../quests/quest';
import { countDoneSteps, getCurrentStep, isFinished, news, startQuest } from '../quests/questProgress';
import { findGuest } from '../world/characters';
import { clock } from '../world/state';
import { createIcon, getElement } from './elements';
import { enterRoom } from './enterRoom';
import { goPlay, showLevels } from './playPanel';
import { celebrate } from './questCelebration';
import { setMode } from './sidePanel';
import { afterTrip } from './travelScreen';

// The story of a quest with its next step, and the note that shows this for a moment when something happens.

const NOTE_SECONDS = 7;

/** How long someone waits before they ask for help, so that the player has seen where they are. */
const TALK_DELAY = 600;

const questNote = getElement('questNote');

/** What the note shows now. */
let shownNote = '';

function goToStep({ activity, room }: QuestStep): void {
  if (activity && isChallenge(activity)) {
    showLevels(activity);

    return;
  }

  if (activity) {
    goPlay(activity);
  } else {
    enterRoom(room);
  }

  setMode(null);
}

/** Goes on with the next step, or goes to who asks for help. */
function goOn(quest: Quest): void {
  const step = getCurrentStep(quest);

  if (step) {
    goToStep(step);

    return;
  }

  enterRoom(quest.home);
  startQuest(quest);
  setMode(null);

  const askForHelp = () => {
    const giver = findGuest(quest.giver);

    if (giver) {
      showBubble(giver, quest.intro);
    }
  };

  afterTrip(() => setTimeout(askForHelp, TALK_DELAY));
}

/** A dot for every step, which is filled once it is done. The last of those can jump, for a step that was just done. */
export function createQuestProgress(quest: Quest, isNews = false): HTMLElement {
  const doneCount = countDoneSteps(quest);
  const progress = document.createElement('span');
  progress.className = 'quest-progress';
  progress.setAttribute('role', 'img');
  progress.setAttribute('aria-label', fillIn(texts.menus.stepsDone, { count: doneCount, total: quest.steps.length }));

  for (let i = 0; i < quest.steps.length; i++) {
    const dot = document.createElement('i');
    dot.classList.toggle('done', i < doneCount);
    dot.classList.toggle('latest', isNews && i === doneCount - 1);
    progress.append(dot);
  }

  return progress;
}

function createLine(step: Pick<QuestStep, 'icon'>, text: string, isNext = false): HTMLElement {
  const line = document.createElement('li');
  line.classList.toggle('next', isNext);
  line.append(createIcon(step.icon), text);

  return line;
}

/** The story so far. What comes after the next step stays a surprise. */
export function createQuestScreen(quest: Quest): HTMLElement[] {
  const step = getCurrentStep(quest);
  const doneSteps = quest.steps.slice(0, countDoneSteps(quest));
  const story = document.createElement('ol');
  story.className = 'quest-story';
  story.append(
    createLine({ icon: 'speech' }, `${quest.giver}: ${quest.intro}`),
    ...doneSteps.map((doneStep) => createLine(doneStep, doneStep.story)),
  );

  if (step) {
    story.append(createLine(step, step.task, true));
  } else if (isFinished(quest)) {
    return [createQuestProgress(quest), story];
  }

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'button quest-button';
  button.textContent = texts.menus.letsGo;
  button.onclick = () => goOn(quest);

  return [createQuestProgress(quest), story, button];
}

/** Opens the story of the quest in which something happened. */
let openNews = (): void => {};

/** Shows what to do next for a moment after a step is done, or celebrates the end of the quest. Called every frame. */
export function updateQuestNews(): void {
  const { quest, at } = news;
  const isShown = quest !== null && clock.now - at < NOTE_SECONDS;
  questNote.hidden = !isShown || isFinished(quest);

  if (!isShown) {
    return;
  }

  const newNote = `${quest.id}|${countDoneSteps(quest)}`;

  if (newNote !== shownNote) {
    shownNote = newNote;
    const step = getCurrentStep(quest);
    const progress = createQuestProgress(quest, true);

    if (step) {
      const text = document.createElement('b');
      text.textContent = step.task;
      questNote.replaceChildren(createIcon(step.icon), text, progress);
    } else {
      celebrate(quest, progress, openNews);
    }
  }
}

export function setUpQuestNews(showQuest: (quest: Quest) => void): void {
  openNews = () => {
    if (news.quest) {
      setMode('play');
      showQuest(news.quest);
    }
  };

  questNote.onclick = openNews;
}
