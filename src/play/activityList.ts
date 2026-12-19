import type { Activity } from './activity';
import { ANIMAL_SHELTER } from './animalShelter';
import { BASKETBALL } from './basketball';
import { DANCE_STEPS } from './danceSteps';
import { GARDEN } from './garden';
import { HURDLES } from './hurdles';
import { JOBS } from './jobs/jobList';

/** Everything in the Play menu, in the order in which it is offered within each group. */
export const ACTIVITIES: Activity[] = [...JOBS, DANCE_STEPS, BASKETBALL, HURDLES, GARDEN, ANIMAL_SHELTER];
