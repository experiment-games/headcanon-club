import type { IconName } from '../drawing/icons';
import { texts } from '../languages/texts';
import { type Activity, ACTIVITY_GROUPS, type ActivityGroup } from '../play/activity';
import { listActivities } from '../play/activityList';
import { getBest, isChallenge, toggleHelp } from '../play/challenge';
import { countCoins } from '../play/coins';
import { type Level, LEVEL_NAMES, LEVELS } from '../play/level';
import { getDoneCount, isNewTo, play } from '../play/playState';
import { canPlayHere, startActivity, stopActivity } from '../play/runActivity';
import type { Quest } from '../quests/quest';
import { listQuests } from '../quests/questList';
import { isFinished } from '../quests/questProgress';
import { saveGame } from '../save';
import { unlockAudio } from '../sound';
import { getCoins } from '../unlocks';
import { createCollectionRow } from './collectionRow';
import { createIcon, getElement, setPressed } from './elements';
import { enterRoom } from './enterRoom';
import { createQuestProgress, createQuestScreen } from './questScreen';
import { createCoins } from './unlockShop';

const playBar = getElement('playBar');
const playStatus = getElement('playStatus');
const playHint = getElement('playHint');
const playTitle = getElement('playTitle');
const playPanelButton = getElement('playPanelButton');
const playScreen = getElement('playScreen');
const helpButton = getElement('helpButton');

const STORIES_NAME = texts.menus.yourStories;

/** The activity that the player picks a level for, and what to do once it has started. Null while all of them are shown. */
let levelChoice: { activity: Activity; onStart?: () => void } | null = null;

/** The quest that the player reads. Null while everything that there is to play is shown. */
let openQuest: Quest | null = null;

/** Whether the player looks through the quests that they finished. */
let isInStories = false;

let shownPlay = '';

/** A number with an icon of what is counted. */
function createCount(icon: IconName, label: string, amount: number): HTMLElement {
  const count = document.createElement('span');
  count.className = 'icon-count';
  count.title = label;
  count.append(createIcon(icon), String(amount));

  return count;
}

function createBest(activity: Activity, level: Level): HTMLElement {
  return createCount('star', texts.menus.mostInARow, getBest(activity, level));
}

/** The record at a level, and the coins for a task there if a harder level gives more. */
function createLevelCounts(activity: Activity, level: Level): HTMLElement {
  const best = createBest(activity, level);

  if (!activity.coinsPerLevel) {
    return best;
  }

  const counts = document.createElement('span');
  counts.className = 'icon-counts';
  counts.append(best, createCount('coin', texts.menus.coins, countCoins(activity, level)));

  return counts;
}

/** Shows everything that there is to play. */
export function showActivities(): void {
  levelChoice = null;
  openQuest = null;
  isInStories = false;
}

/** Shows the story of a quest, and what to do next. */
export function showQuest(quest: Quest): void {
  showActivities();
  openQuest = quest;
}

/** Shows the quests that the player finished. Everywhere else, there are only those with something to do. */
function showStories(): void {
  showActivities();
  isInStories = true;
}

/** Lets the player pick how hard something is, before it starts. */
export function showLevels(activity: Activity, onStart?: () => void): void {
  showActivities();
  levelChoice = { activity, onStart };
}

/** Starts an activity here if that is possible, or else in the room that is made for it. */
export function goPlay(activity: Activity, level?: Level): void {
  if (!canPlayHere(activity)) {
    enterRoom(activity.home);
  }

  startActivity(activity, level);
  saveGame();
}

function createCard(icon: IconName, name: string, count: HTMLElement, onClick: () => void): HTMLElement {
  const label = document.createElement('b');
  label.textContent = name;

  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'choice-card';
  card.append(createIcon(icon), label, count);
  card.onclick = onClick;

  return card;
}

function createActivityCard(activity: Activity, close: () => void): HTMLElement {
  const { icon, name, countIcon, countLabel } = activity;

  const card = createCard(icon, name, createCount(countIcon, countLabel, getDoneCount(activity)), () => {
    if (isChallenge(activity)) {
      showLevels(activity);
    } else {
      goPlay(activity);
      close();
    }
  });
  setPressed(card, activity === play.activity);

  return card;
}

function createLevelCard(level: Level, close: () => void): HTMLElement {
  const { activity, onStart } = levelChoice!;
  const { icon, name } = LEVELS[level];

  const card = createCard(icon, name, createLevelCounts(activity, level), () => {
    goPlay(activity, level);
    onStart?.();
    close();
  });
  setPressed(card, activity === play.activity && level === play.level);

  return card;
}

function createGrid(cards: HTMLElement[]): HTMLElement {
  const grid = document.createElement('div');
  grid.className = 'choice-grid';
  grid.append(...cards);

  return grid;
}

/** Null for a group that nothing in the club belongs to. */
function createGroup(activityGroup: ActivityGroup, close: () => void): HTMLElement | null {
  const activities = listActivities().filter((activity) => activity.group === activityGroup);

  if (!activities.length) {
    return null;
  }

  const heading = document.createElement('h3');
  heading.textContent = ACTIVITY_GROUPS[activityGroup];

  const group = document.createElement('div');
  group.className = 'play-group';
  group.append(heading, createGrid(activities.map((activity) => createActivityCard(activity, close))));

  return group;
}

function createQuestCard(quest: Quest): HTMLElement {
  return createCard(quest.icon, quest.name, createQuestProgress(quest), () => showQuest(quest));
}

/** The way to the quests that are done. */
function createStoriesButton(): HTMLElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'button stories-button';
  button.append(createIcon('book'), STORIES_NAME);
  button.onclick = showStories;

  return button;
}

/**
 * The quests with something left to do, with the finished ones behind a button next to the heading. Null if the club has no
 * quests.
 */
function createQuestGroup(): HTMLElement | null {
  const quests = listQuests();
  const openQuests = quests.filter((quest) => !isFinished(quest));

  if (!quests.length) {
    return null;
  }

  const heading = document.createElement('h3');
  heading.textContent = texts.menus.quests;

  const header = document.createElement('div');
  header.className = 'quest-header';
  header.append(heading, ...(openQuests.length < quests.length ? [createStoriesButton()] : []));

  const group = document.createElement('div');
  group.className = 'play-group quests';
  group.append(header, createGrid(openQuests.map(createQuestCard)));

  return group;
}

/** Where the Back button leads to. Null if there is nothing to go back to. */
function getWayBack(): (() => void) | null {
  if (openQuest && isFinished(openQuest)) {
    return showStories;
  }

  return levelChoice || openQuest || isInStories ? showActivities : null;
}

function updateScreen(close: () => void): void {
  const goBack = getWayBack();
  playTitle.textContent =
    levelChoice?.activity.name ?? openQuest?.name ?? (isInStories ? STORIES_NAME : texts.menus.play);
  playPanelButton.textContent = goBack ? texts.menus.back : texts.menus.done;
  playPanelButton.onclick = goBack ?? close;

  if (levelChoice) {
    const levels = createGrid(LEVEL_NAMES.map((level) => createLevelCard(level, close)));
    const collection = createCollectionRow(levelChoice.activity);
    playScreen.replaceChildren(levels, ...(collection ? [collection] : []));
  } else if (openQuest) {
    playScreen.replaceChildren(...createQuestScreen(openQuest));
  } else if (isInStories) {
    playScreen.replaceChildren(createGrid(listQuests().filter(isFinished).map(createQuestCard)));
  } else {
    const groups = Object.keys(ACTIVITY_GROUPS) as ActivityGroup[];
    const shownGroups = [createQuestGroup(), ...groups.map((group) => createGroup(group, close))];
    playScreen.replaceChildren(...shownGroups.filter((group) => group !== null));
  }
}

/** The level that the player picked, and how well they did at it. */
function createChallengeStatus(activity: Activity): HTMLElement[] {
  const { icon, name } = LEVELS[play.level];
  const level = document.createElement('span');
  level.className = 'icon-count';
  level.title = name;
  level.setAttribute('role', 'img');
  level.setAttribute('aria-label', name);
  level.append(createIcon(icon));

  return [level, createBest(activity, play.level)];
}

/** Shows what there is to play, and how the current activity goes. Called every frame. */
export function updatePlayPanel(close: () => void): void {
  const { activity, level, doneCounts, rows, quests, collecting, isHelpOffered, hasHelp } = play;
  const screenId = levelChoice?.activity.id ?? openQuest?.id;
  const state = [
    screenId,
    isInStories,
    activity?.id,
    level,
    doneCounts,
    rows,
    quests,
    collecting,
    isHelpOffered,
    hasHelp,
    getCoins(),
  ];
  const newPlay = JSON.stringify(state);

  if (newPlay === shownPlay) {
    return;
  }

  shownPlay = newPlay;
  updateScreen(close);
  helpButton.classList.toggle('offered', isHelpOffered);
  setPressed(helpButton, hasHelp);
  playBar.classList.toggle('visible', activity !== null);

  if (activity) {
    const challengeStatus = isChallenge(activity) ? createChallengeStatus(activity) : [];
    playStatus.replaceChildren(createIcon(activity.icon), ...challengeStatus, createCoins(getCoins()));
    playHint.textContent = (isNewTo(activity) && activity.hint) || '';
  }
}

export function setUpPlayPanel(): void {
  getElement('stopPlayButton').onclick = stopActivity;
  helpButton.prepend(createIcon('help'));

  helpButton.onclick = () => {
    unlockAudio();
    toggleHelp();

    // Otherwise the space bar would press this button again, instead of playing.
    helpButton.blur();
  };
}
