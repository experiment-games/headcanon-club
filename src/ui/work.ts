import { getContext } from '../drawing/canvas';
import { drawIcon, ICON_SIZE, type IconName } from '../drawing/icons';
import type { JobDefinition } from '../jobs/definition';
import { JOBS } from '../jobs/jobList';
import { startJob, stopJob } from '../jobs/runJob';
import { getServedCount, work } from '../jobs/workState';
import { saveGame } from '../save';
import { getElement, setPressed } from './elements';

const workBar = getElement('workBar');
const workCount = getElement('workCount');
const jobCards = getElement('jobCards');

let shownWork = '';

function createIcon(name: IconName): HTMLElement {
  const canvas = document.createElement('canvas');
  canvas.width = ICON_SIZE;
  canvas.height = ICON_SIZE;
  canvas.className = 'icon';
  canvas.setAttribute('aria-hidden', 'true');
  drawIcon(getContext(canvas), name, 0, 0);

  return canvas;
}

/** A smiley with the number of customers that were served. */
function createCount(job: JobDefinition): HTMLElement {
  const count = document.createElement('span');
  count.className = 'served-count';
  count.title = 'Happy customers';
  count.append(createIcon('happy'), String(getServedCount(job)));

  return count;
}

function createJobCard(job: JobDefinition, close: () => void): HTMLElement {
  const name = document.createElement('b');
  name.textContent = job.name;

  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'job-card';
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
  const newWork = JSON.stringify([work.job?.id, work.servedCounts]);

  if (newWork === shownWork) {
    return;
  }

  shownWork = newWork;
  jobCards.replaceChildren(...JOBS.map((job) => createJobCard(job, close)));
  workBar.classList.toggle('visible', work.job !== null);

  if (work.job) {
    workCount.replaceChildren(createIcon(work.job.icon), createCount(work.job));
    getElement('hint').style.display = 'none';
  }
}

export function setUpWork(): void {
  getElement('stopWorkButton').onclick = stopJob;
}
