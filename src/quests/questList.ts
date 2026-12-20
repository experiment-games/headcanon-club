import { texts } from '../languages/texts';
import { DRAGON_NURSERY } from '../play/dragonNursery';
import { FISHING } from '../play/fishing/fishing';
import { GARDEN } from '../play/garden';
import { JOBS } from '../play/jobs/jobList';
import { ODD_MACHINE } from '../play/oddMachine/oddMachine';
import { ROBOT_KENNEL } from '../play/robotKennel';
import { TREASURE_MAPS } from '../play/treasureMaps';
import { TURTLE_BEACH } from '../play/turtleBeach';
import { isActivityInClub, isItemInClub, isPlaceInClub } from '../themeChoices';
import { player } from '../world/characters';
import { getGround } from '../world/roomShapes';
import {
  castle,
  castleHall,
  clubhouse,
  dragonNursery,
  grounds,
  gym,
  inventorsYard,
  pirateCove,
  room,
  wandShop,
} from '../world/state';
import {
  askParrot,
  brewWith,
  connectThings,
  danceWith,
  endSpell,
  finishTask,
  pickUp,
  type Quest,
  type QuestAction,
  talkWith,
} from './quest';

const [CAFE, , , JUICE_BAR] = JOBS;

function isOverLake(): boolean {
  return room === grounds && player.isFlying && getGround(room.shape, player.x, player.y) === 'water';
}

/** In the order in which the Play menu shows them. They can be done in any order. */
export const QUESTS: Quest[] = [
  {
    id: 'dustyParty',
    name: texts.quests.dustyParty.name,
    icon: 'cake',
    giver: 'Mika',
    home: clubhouse,
    intro: texts.quests.dustyParty.intro,
    steps: [
      {
        icon: 'flower',
        task: texts.quests.dustyParty.steps.plant.task,
        story: texts.quests.dustyParty.steps.plant.story,
        ...finishTask(GARDEN),
      },
      {
        icon: 'coffee',
        task: texts.quests.dustyParty.steps.cafe.task,
        story: texts.quests.dustyParty.steps.cafe.story,
        ...finishTask(CAFE),
      },
      {
        icon: 'speech',
        task: texts.quests.dustyParty.steps.invite.task,
        story: texts.quests.dustyParty.steps.invite.story,
        ...talkWith('Poppy', grounds, texts.quests.dustyParty.steps.invite.reply),
      },
      {
        icon: 'note',
        task: texts.quests.dustyParty.steps.music.task,
        story: texts.quests.dustyParty.steps.music.story,
        room: clubhouse,
        target: { type: 'jukebox' },
        isDone: () => room === clubhouse && room.musicOn,
      },
      {
        icon: 'heart',
        task: texts.quests.dustyParty.steps.dance.task,
        story: texts.quests.dustyParty.steps.dance.story,
        ...danceWith('Dusty', clubhouse),
      },
    ],
  },
  {
    id: 'magicHiccups',
    name: texts.quests.magicHiccups.name,
    icon: 'dragon',
    giver: 'Maple',
    home: dragonNursery,
    intro: texts.quests.magicHiccups.intro,
    steps: [
      {
        task: texts.quests.magicHiccups.steps.wand.task,
        story: texts.quests.magicHiccups.steps.wand.story,
        ...pickUp('wand', wandShop, 'wandRack'),
      },
      {
        icon: 'wave',
        task: texts.quests.magicHiccups.steps.table.task,
        story: texts.quests.magicHiccups.steps.table.story,
        ...endSpell('float', 'table', clubhouse),
      },
      {
        icon: 'bolt',
        task: texts.quests.magicHiccups.steps.bench.task,
        story: texts.quests.magicHiccups.steps.bench.story,
        ...endSpell('wake', 'gymBench', gym),
      },
      {
        icon: 'cocoa',
        task: texts.quests.magicHiccups.steps.dragons.task,
        story: texts.quests.magicHiccups.steps.dragons.story,
        ...finishTask(DRAGON_NURSERY),
      },
      {
        icon: 'note',
        task: texts.quests.magicHiccups.steps.dance.task,
        story: texts.quests.magicHiccups.steps.dance.story,
        ...danceWith('Ember', dragonNursery),
      },
    ],
  },
  {
    id: 'fallenStar',
    name: texts.quests.fallenStar.name,
    icon: 'star',
    giver: 'Juniper',
    home: wandShop,
    intro: texts.quests.fallenStar.intro,
    steps: [
      {
        task: texts.quests.fallenStar.steps.broom.task,
        story: texts.quests.fallenStar.steps.broom.story,
        ...pickUp('broom', castle, 'broomShed'),
      },
      {
        icon: 'broom',
        task: texts.quests.fallenStar.steps.lake.task,
        story: texts.quests.fallenStar.steps.lake.story,
        room: grounds,
        isDone: isOverLake,
      },
      {
        icon: 'fish',
        task: texts.quests.fallenStar.steps.fishing.task,
        story: texts.quests.fallenStar.steps.fishing.story,
        ...finishTask(FISHING),
      },
      {
        icon: 'star',
        task: texts.quests.fallenStar.steps.starDust.task,
        story: texts.quests.fallenStar.steps.starDust.story,
        ...brewWith('starDust', castleHall),
      },
      {
        icon: 'speech',
        task: texts.quests.fallenStar.steps.tell.task,
        story: texts.quests.fallenStar.steps.tell.story,
        ...talkWith('Juniper', wandShop, texts.quests.fallenStar.steps.tell.reply),
      },
    ],
  },
  {
    id: 'captainsMap',
    name: texts.quests.captainsMap.name,
    icon: 'treasureMap',
    giver: 'Barnacle',
    home: pirateCove,
    intro: texts.quests.captainsMap.intro,
    steps: [
      {
        icon: 'feather',
        task: texts.quests.captainsMap.steps.parrot.task,
        story: texts.quests.captainsMap.steps.parrot.story,
        ...askParrot('parrotPerch', pirateCove, texts.quests.captainsMap.steps.parrot.clue),
      },
      {
        icon: 'turtle',
        task: texts.quests.captainsMap.steps.turtle.task,
        story: texts.quests.captainsMap.steps.turtle.story,
        ...finishTask(TURTLE_BEACH),
      },
      {
        icon: 'orangeJuice',
        task: texts.quests.captainsMap.steps.juice.task,
        story: texts.quests.captainsMap.steps.juice.story,
        ...finishTask(JUICE_BAR),
      },
      {
        icon: 'treasureMap',
        task: texts.quests.captainsMap.steps.treasure.task,
        story: texts.quests.captainsMap.steps.treasure.story,
        ...finishTask(TREASURE_MAPS),
      },
      {
        icon: 'speech',
        task: texts.quests.captainsMap.steps.tell.task,
        story: texts.quests.captainsMap.steps.tell.story,
        ...talkWith('Barnacle', pirateCove, texts.quests.captainsMap.steps.tell.reply),
      },
    ],
  },
  {
    id: 'wavingMachine',
    name: texts.quests.wavingMachine.name,
    icon: 'cog',
    giver: 'Rivet',
    home: inventorsYard,
    intro: texts.quests.wavingMachine.intro,
    steps: [
      {
        task: texts.quests.wavingMachine.steps.wire.task,
        story: texts.quests.wavingMachine.steps.wire.story,
        ...pickUp('spool', inventorsYard, 'spoolRack'),
      },
      {
        icon: 'plug',
        task: texts.quests.wavingMachine.steps.connect.task,
        story: texts.quests.wavingMachine.steps.connect.story,
        ...connectThings(inventorsYard, 'lever'),
      },
      {
        icon: 'cog',
        task: texts.quests.wavingMachine.steps.fix.task,
        story: texts.quests.wavingMachine.steps.fix.story,
        ...finishTask(ODD_MACHINE),
      },
      {
        icon: 'battery',
        task: texts.quests.wavingMachine.steps.robot.task,
        story: texts.quests.wavingMachine.steps.robot.story,
        ...finishTask(ROBOT_KENNEL),
      },
      {
        icon: 'speech',
        task: texts.quests.wavingMachine.steps.tell.task,
        story: texts.quests.wavingMachine.steps.tell.story,
        ...talkWith('Rivet', inventorsYard, texts.quests.wavingMachine.steps.tell.reply),
      },
    ],
  },
];

function isPossible({ room: home, activity, target }: QuestAction): boolean {
  const isTargetThere = !target || !('type' in target) || isItemInClub({ id: target.type });

  return isPlaceInClub(home.shape.id) && isTargetThere && (!activity || isActivityInClub(activity.id));
}

/** The quests that only need what is in the club. */
export function listQuests(): Quest[] {
  return QUESTS.filter(({ home, steps }) => isPlaceInClub(home.shape.id) && steps.every(isPossible));
}
