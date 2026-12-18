import { prepareFirstCustomer, sendCustomersAway, updateCustomers } from './customers';
import type { JobDefinition } from './definition';
import { removeOldEffects } from './effects';
import { putEverythingDown, updatePlayerWork } from './playerWork';
import { placeMissingStations } from './stations';
import { work } from './workState';

export function stopJob(): void {
  work.job = null;
  putEverythingDown();
  sendCustomersAway();
}

export function startJob(job: JobDefinition): void {
  if (work.job === job) {
    return;
  }

  stopJob();
  work.job = job;
  work.servedThisShift = 0;
  placeMissingStations();
  prepareFirstCustomer();
}

/** Moves the current job forward in time. Also needed after stopping, because customers still have to walk out. */
export function updateJob(seconds: number): void {
  updateCustomers(seconds);
  updatePlayerWork(seconds);
  removeOldEffects();
}
