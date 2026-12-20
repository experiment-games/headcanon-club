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
    name: 'A party for Dusty',
    icon: 'cake',
    giver: 'Mika',
    home: clubhouse,
    intro: "Dusty cleans for us all day. Let's throw Dusty a party!",
    steps: [
      {
        icon: 'flower',
        task: 'Help a plant grow',
        story: 'First some flowers, fresh from the greenhouse.',
        ...finishTask(GARDEN),
      },
      {
        icon: 'coffee',
        task: 'Help in the café',
        story: 'Then something tasty. Everyone in the café wanted to know who it was for.',
        ...finishTask(CAFE),
      },
      {
        icon: 'speech',
        task: 'Invite Poppy',
        story: 'Poppy said yes before you were done asking.',
        ...talkWith('Poppy', grounds, "A party for Dusty? I'll be there!"),
      },
      {
        icon: 'note',
        task: 'Put on some music',
        story: 'The jukebox knew just the right song.',
        room: clubhouse,
        target: { type: 'jukebox' },
        isDone: () => room === clubhouse && room.musicOn,
      },
      {
        icon: 'heart',
        task: 'Dance with Dusty',
        story: 'Dusty went around and around. That is how Dusty dances.',
        ...danceWith('Dusty', clubhouse),
      },
    ],
  },
  {
    id: 'magicHiccups',
    name: 'The magic hiccups',
    icon: 'dragon',
    giver: 'Maple',
    home: dragonNursery,
    intro: 'Ember has the hiccups, and every hiccup is a spell! Can you help?',
    steps: [
      {
        task: 'Take a wand',
        story: 'Little spells were flying all over the club. You took a wand to catch them.',
        ...pickUp('wand', wandShop, 'wandRack'),
      },
      {
        icon: 'wave',
        task: 'Bring the table down',
        story: 'A table hung in the air in the Clubhouse. One wave, and it came down.',
        ...endSpell('float', 'table', clubhouse),
      },
      {
        icon: 'bolt',
        task: 'Calm the jumpy bench',
        story: 'A bench hopped around the gym. It was only a bit shy.',
        ...endSpell('wake', 'gymBench', gym),
      },
      {
        icon: 'cocoa',
        task: 'Help the little dragons',
        story: 'Back in the nursery, everyone got something cosy.',
        ...finishTask(DRAGON_NURSERY),
      },
      {
        icon: 'note',
        task: 'Dance with Ember',
        story: 'You danced until the hiccups were only hiccups again.',
        ...danceWith('Ember', dragonNursery),
      },
    ],
  },
  {
    id: 'fallenStar',
    name: 'The runaway star',
    icon: 'star',
    giver: 'Juniper',
    home: wandShop,
    intro: 'One of our stars flew out of the jar! I saw it go to the lake.',
    steps: [
      {
        task: 'Take a broom',
        story: 'Nobody can walk to the middle of a lake. Luckily there were brooms.',
        ...pickUp('broom', castle, 'broomShed'),
      },
      {
        icon: 'broom',
        task: 'Fly over the lake',
        story: 'From up there, you saw something shine in the water.',
        room: grounds,
        isDone: isOverLake,
      },
      {
        icon: 'fish',
        task: 'Go fishing',
        story: 'You let the fish go again, and it brought you the star.',
        ...finishTask(FISHING),
      },
      {
        icon: 'star',
        task: 'Cook up star dust',
        story: 'The star was cold and pale. Star dust from the cauldron made it shine again.',
        ...brewWith('starDust', castleHall),
      },
      {
        icon: 'speech',
        task: 'Tell Juniper',
        story: 'The star went back into its jar. Juniper says it waves at you now.',
        ...talkWith('Juniper', wandShop, 'You found our star! Look how it shines!'),
      },
    ],
  },
  {
    id: 'captainsMap',
    name: "The captain's map",
    icon: 'treasureMap',
    giver: 'Barnacle',
    home: pirateCove,
    intro: 'The wind tore up our treasure map! Can you help me find the pieces?',
    steps: [
      {
        icon: 'feather',
        task: 'Ask the parrot',
        story: 'The parrot had seen it all. One piece went to the turtles, and one to the juice.',
        ...askParrot('parrotPerch', pirateCove, 'Turtles! Juice! Turtles! Juice! Squawk!'),
      },
      {
        icon: 'turtle',
        task: 'Help a baby turtle',
        story: 'A little turtle wore the first piece as a hat. You got it back with a splash.',
        ...finishTask(TURTLE_BEACH),
      },
      {
        icon: 'orangeJuice',
        task: 'Mix a fruit juice',
        story: 'The second piece was under a glass. Now the sea on the map is orange.',
        ...finishTask(JUICE_BAR),
      },
      {
        icon: 'treasureMap',
        task: 'Dig up a treasure',
        story: 'You put the pieces together, followed the map and dug. There was a small chest!',
        ...finishTask(TREASURE_MAPS),
      },
      {
        icon: 'speech',
        task: 'Tell Barnacle',
        story: 'In the chest was a drawing of the whole crew, with one empty spot. Now you are in it.',
        ...talkWith('Barnacle', pirateCove, 'A drawing of our crew! And look, they left a spot for you.'),
      },
    ],
  },
  {
    id: 'wavingMachine',
    name: 'The machine that waves',
    icon: 'cog',
    giver: 'Rivet',
    home: inventorsYard,
    intro: 'I want to build a machine that waves at everyone! Will you help me?',
    steps: [
      {
        task: 'Take some wire',
        story: 'Every machine starts with a good bit of wire.',
        ...pickUp('spool', inventorsYard, 'spoolRack'),
      },
      {
        icon: 'plug',
        task: 'Connect two things',
        story: 'One wire, two ends, and a spark that jumped from here to there.',
        ...connectThings(inventorsYard, 'lever'),
      },
      {
        icon: 'cog',
        task: 'Fix the odd machine',
        story: 'The odd machine knew how to count. Now yours does too.',
        ...finishTask(ODD_MACHINE),
      },
      {
        icon: 'battery',
        task: 'Help a little robot',
        story: 'In the kennel, the little robots showed you how they wave.',
        ...finishTask(ROBOT_KENNEL),
      },
      {
        icon: 'speech',
        task: 'Tell Rivet',
        story: 'Rivet pulled the lever. The machine thought about it, and then it waved.',
        ...talkWith('Rivet', inventorsYard, 'It waves! It really waves! Wave back, quick!'),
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
