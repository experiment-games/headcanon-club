import type { IconName } from '../drawing/icons';
import { type Activity, ACTIVITY_GROUPS, type ActivityGroup } from '../play/activity';
import { ACTIVITIES } from '../play/activityList';
import { getBest, isChallenge, toggleHelp } from '../play/challenge';
import { type Level, LEVEL_NAMES, LEVELS } from '../play/level';
import { getDoneCount, isNewTo, play } from '../play/playState';
import { canPlayHere, startActivity, stopActivity } from '../play/runActivity';
import { saveGame } from '../save';
import { unlockAudio } from '../sound';
import { getCoins } from '../unlocks';
import { createIcon, getElement, setPressed } from './elements';
import { enterRoom } from './enterRoom';
import { createCoins } from './unlockShop';

const playBar = getElement('playBar');
const playStatus = getElement('playStatus');
const playHint = getElement('playHint');
const playTitle = getElement('playTitle');
const playPanelButton = getElement('playPanelButton');
const playScreen = getElement('playScreen');
const helpButton = getElement('helpButton');

/** The activity that the player picks a level for, and what to do once it has started. Null while all of them are shown. */
let levelChoice: { activity: Activity; onStart?: () => void } | null = null;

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
  return createCount('star', 'Your most in a row', getBest(activity, level));
}

/** Shows everything that there is to play. */
export function showActivities(): void {
  levelChoice = null;
}

/** Lets the player pick how hard something is, before it starts. */
export function showLevels(activity: Activity, onStart?: () => void): void {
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

  const card = createCard(icon, name, createBest(activity, level), () => {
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

function createGroup(activityGroup: ActivityGroup, close: () => void): HTMLElement {
  const heading = document.createElement('h3');
  heading.textContent = ACTIVITY_GROUPS[activityGroup];

  const activities = ACTIVITIES.filter((activity) => activity.group === activityGroup);
  const group = document.createElement('div');
  group.className = 'play-group';
  group.append(heading, createGrid(activities.map((activity) => createActivityCard(activity, close))));

  return group;
}

function updateScreen(close: () => void): void {
  playTitle.textContent = levelChoice?.activity.name ?? 'Play';
  playPanelButton.textContent = levelChoice ? 'Back' : 'Done';
  playPanelButton.onclick = levelChoice ? showActivities : close;

  if (levelChoice) {
    playScreen.replaceChildren(createGrid(LEVEL_NAMES.map((level) => createLevelCard(level, close))));
  } else {
    const groups = Object.keys(ACTIVITY_GROUPS) as ActivityGroup[];
    playScreen.replaceChildren(...groups.map((group) => createGroup(group, close)));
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
  const { activity, level, doneCounts, rows, isHelpOffered, hasHelp } = play;
  const choiceId = levelChoice?.activity.id;
  const newPlay = JSON.stringify([choiceId, activity?.id, level, doneCounts, rows, isHelpOffered, hasHelp, getCoins()]);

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
