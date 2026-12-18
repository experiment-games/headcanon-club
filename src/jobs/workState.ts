import type { JobDefinition } from './definition';
import { JOBS } from './jobList';

export interface WorkState {
  /** The job that the player is doing now, if any. */
  job: JobDefinition | null;
  /** Customers served since starting this job. More of them makes it busier. */
  servedThisShift: number;
  /** Customers ever served, per job. */
  servedCounts: Record<string, number>;
}

export interface WorkSave {
  served: Record<string, number>;
}

export const work: WorkState = { job: null, servedThisShift: 0, servedCounts: {} };

export function isWorking(): boolean {
  return work.job !== null;
}

export function getServedCount(job: JobDefinition): number {
  return work.servedCounts[job.id] ?? 0;
}

export function recordServedCustomer(job: JobDefinition): void {
  work.servedThisShift++;
  work.servedCounts[job.id] = getServedCount(job) + 1;
}

export function createWorkSave(): WorkSave {
  return { served: { ...work.servedCounts } };
}

/** Restores the counts of known jobs. Anything unusable counts as zero. */
export function restoreWork(saved: WorkSave | undefined): void {
  work.job = null;
  work.servedThisShift = 0;
  work.servedCounts = {};

  for (const { id } of JOBS) {
    const count: unknown = saved?.served?.[id];

    if (Number.isSafeInteger(count) && Number(count) > 0) {
      work.servedCounts[id] = Number(count);
    }
  }
}
