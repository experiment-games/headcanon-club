import { isActivityInClub } from '../themeChoices';
import type { Activity } from './activity';
import { ANIMAL_SHELTER } from './animalShelter';
import { BASKETBALL } from './basketball';
import { BROOM_FLIGHT } from './broomFlight/broomFlight';
import { CASES } from './cases/cases';
import { CRANE_STACKING } from './craneStacking/craneStacking';
import { DANCE_STEPS } from './danceSteps';
import { DRAGON_NURSERY } from './dragonNursery';
import { FISHING } from './fishing/fishing';
import { GARDEN } from './garden';
import { GLOOP_TUNNELS } from './gloopTunnels/gloopTunnels';
import { HURDLES } from './hurdles';
import { JOBS } from './jobs/jobList';
import { ODD_MACHINE } from './oddMachine/oddMachine';
import { RAFT_RACE } from './raftRace/raftRace';
import { ROBOT_KENNEL } from './robotKennel';
import { ROOFTOP_RUN } from './rooftopRun/rooftopRun';
import { RUNAWAY_BOOKS } from './runawayBooks';
import { SCRAPYARD_RUN } from './scrapyardRun/scrapyardRun';
import { SPACE_VISITORS } from './spaceVisitors/spaceVisitors';
import { TREASURE_MAPS } from './treasureMaps';
import { TURTLE_BEACH } from './turtleBeach';
import { TABLE_FOOTBALL } from './tableFootball/tableFootball';

/** Everything in the Play menu, in the order in which it is offered within each group. */
export const ACTIVITIES: Activity[] = [
  ...JOBS,
  DANCE_STEPS,
  BASKETBALL,
  HURDLES,
  TABLE_FOOTBALL,
  FISHING,
  BROOM_FLIGHT,
  RAFT_RACE,
  ROOFTOP_RUN,
  CRANE_STACKING,
  SPACE_VISITORS,
  RUNAWAY_BOOKS,
  CASES,
  ODD_MACHINE,
  SCRAPYARD_RUN,
  GLOOP_TUNNELS,
  TREASURE_MAPS,
  GARDEN,
  ANIMAL_SHELTER,
  DRAGON_NURSERY,
  TURTLE_BEACH,
  ROBOT_KENNEL,
];

/** Everything that there is to do in the club. */
export function listActivities(): Activity[] {
  return ACTIVITIES.filter(({ id }) => isActivityInClub(id));
}
