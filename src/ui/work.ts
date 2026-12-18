import type { JobDefinition } from '../jobs/definition';
import { JOBS } from '../jobs/jobList';
import { startJob, stopJob } from '../jobs/runJob';
import { getServedCount, work } from '../jobs/workState';
import { saveGame } from '../save';
import { getCoins } from '../unlocks';
import { createIcon, getElement, setPressed } from './elements';
import { createCoins } from './unlockShop';

const workBar = getElement('workBar');
const workCount = getElement('workCount');
const jobCards = getElement('jobCards');

let shownWork = '';

/** A smiley with the number of customers that were served. */
function createCount(job: JobDefinition): HTMLElement {
  const count = document.createElement('span');
  count.className = 'icon-count';
  count.title = 'Happy customers';
  count.append(createIcon('happy'), String(getServedCount(job)));

  return count;
}

function createJobCard(job: JobDefinition, close: () => void): HTMLElement {
  const name = document.createElement('b');
  name.textContent = job.name;

  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'choice-card';
  card.append(createIcon(job.icon), name, createCount(job));
  setPressed(card, job === work.job);

  card.onclick = () => {
    startJob(job);
    saveGame();
    close();
  };

  return card;
}

/** Shows the jobs to choose from, and how the current one goes. Called every frame. */
export function updateWork(close: () => void): void {
  const newWork = JSON.stringify([work.job?.id, work.servedCounts, getCoins()]);

  if (newWork === shownWork) {
    return;
  }

  shownWork = newWork;
  jobCards.replaceChildren(...JOBS.map((job) => createJobCard(job, close)));
  workBar.classList.toggle('visible', work.job !== null);

  if (work.job) {
    workCount.replaceChildren(createIcon(work.job.icon), createCoins(getCoins()));
    getElement('hint').style.display = 'none';
  }
}

export function setUpWork(): void {
  getElement('stopWorkButton').onclick = stopJob;
}
