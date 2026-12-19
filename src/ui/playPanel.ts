import { type Activity, ACTIVITY_GROUPS, type ActivityGroup } from '../play/activity';
import { ACTIVITIES } from '../play/activityList';
import { getDoneCount, isNewTo, play } from '../play/playState';
import { startActivity, stopActivity } from '../play/runActivity';
import { saveGame } from '../save';
import { getCoins } from '../unlocks';
import { isOwnRoom } from '../world/rooms';
import { room } from '../world/state';
import { createIcon, getElement, setPressed } from './elements';
import { enterRoom } from './enterRoom';
import { createCoins } from './unlockShop';

const playBar = getElement('playBar');
const playStatus = getElement('playStatus');
const playHint = getElement('playHint');
const playGroups = getElement('playGroups');

let shownPlay = '';

/** How often the player completed an activity, with an icon of what is counted. */
function createCount(activity: Activity): HTMLElement {
  const count = document.createElement('span');
  count.className = 'icon-count';
  count.title = activity.countLabel;
  count.append(createIcon(activity.countIcon), String(getDoneCount(activity)));

  return count;
}

/** Starts an activity here if that is possible, or else in the room that is made for it. */
export function goPlay(activity: Activity): void {
  const canStay = activity.home === room || (activity.isForOwnRooms && isOwnRoom(room));

  if (!canStay) {
    enterRoom(activity.home);
  }

  startActivity(activity);
  saveGame();
}

function createActivityCard(activity: Activity, close: () => void): HTMLElement {
  const name = document.createElement('b');
  name.textContent = activity.name;

  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'choice-card';
  card.append(createIcon(activity.icon), name, createCount(activity));
  setPressed(card, activity === play.activity);

  card.onclick = () => {
    goPlay(activity);
    close();
  };

  return card;
}

function createGroup(group: ActivityGroup, close: () => void): HTMLElement[] {
  const heading = document.createElement('h3');
  heading.textContent = ACTIVITY_GROUPS[group];

  const grid = document.createElement('div');
  grid.className = 'choice-grid';
  const activities = ACTIVITIES.filter((activity) => activity.group === group);
  grid.append(...activities.map((activity) => createActivityCard(activity, close)));

  return [heading, grid];
}

/** Shows what there is to play, and how the current activity goes. Called every frame. */
export function updatePlayPanel(close: () => void): void {
  const { activity } = play;
  const newPlay = JSON.stringify([activity?.id, play.doneCounts, getCoins()]);

  if (newPlay === shownPlay) {
    return;
  }

  shownPlay = newPlay;
  const groups = Object.keys(ACTIVITY_GROUPS) as ActivityGroup[];
  playGroups.replaceChildren(...groups.flatMap((group) => createGroup(group, close)));
  playBar.classList.toggle('visible', activity !== null);

  if (activity) {
    playStatus.replaceChildren(createIcon(activity.icon), createCoins(getCoins()));
    playHint.textContent = isNewTo(activity) ? activity.hint : '';
    getElement('hint').style.display = 'none';
  }
}

export function setUpPlayPanel(): void {
  getElement('stopPlayButton').onclick = stopActivity;
}
