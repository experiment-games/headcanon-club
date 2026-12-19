/** What a new player hears first, in this order. */
export const WELCOME_LINES = ['hey, welcome to the club!', 'all the doors are open'];

/** Things bots say. "{name}" becomes the name of the player. */
export const BOT_LINES = {
  general: [
    'anyone made their own room yet? you pick the shape and colours',
    'the light in here at sunset is unreal',
    'who keeps moving the sofa',
    'someone start the jukebox!',
    'Dusty has cleaned this spot nine times today',
    'brb, checking on the fish',
    'is the arcade free?',
    'this lamp is doing a lot of work tonight',
    'this floor matches my shoes',
  ],
  grounds: [
    'I could sit by the fountain all day',
    'the lake is so still today',
    'I let every fish go again. I think they like the bread',
    'the guesthouse has room for everyone',
    "every building here was somebody's odd idea",
    'have you seen the animals yet? the door with the paw',
    'the bus brought me here ages ago and I stayed',
    'I like how the windows light up in the evening',
  ],
  greenhouse: [
    'it smells so good in here',
    'I talk to the sunflowers. they are great listeners',
    'the fountain makes me sleepy, in a nice way',
    'that lemon tree is taller than last week',
    'plants need friends too',
    'I found a worm! I said hello and put it back',
  ],
  gym: [
    'I missed ten times and it was still fun',
    'who wants to play table football?',
    'these mats are great for lying on',
    'those banners look so good up there',
    'someone left a towel on the lockers',
    'my locker is the yellow one',
  ],
  shelter: [
    'Mochi just blinked at me. best day ever',
    'rabbits jump when they are happy, did you know?',
    'Waffles likes everyone',
    'this is the softest room in the club',
    'I only came to say hi and that was an hour ago',
    'Pixel sits in every box we get',
  ],
  sportsGrounds: [
    'one more run? I have time',
    'first I stretch, then I run, then I nap',
    'the trick is to look at the light',
    'I stopped at every hurdle today and it was lovely',
    'running back is my favourite part. or you take the teleporter',
    'can you hear the crowd? it is mostly Kit',
    'green means go. yellow means oops',
    'good run! same time tomorrow? or now?',
  ],
  music: ['THIS SONG', 'dance floor, now', 'ok this one slaps', 'turn it up!'],
  bar: [
    'One sparkling lemonade, coming up.',
    'Stools are free if you want one.',
    'We close when the sun comes up.',
    'Mind the robot.',
  ],
  reaction: ['haha', 'true', '100%', 'say more', 'lol'],
  answer: ['no idea, ask Bram', 'I think so?', 'only on weekends', "depends who's asking"],
  greeting: ['hey {name}!', 'hi {name}, welcome in', 'oh hey {name}'],
  goodbye: ['see you, {name}!', 'bye {name}!', 'come back soon'],
  vacuum: ['bzzt', '*whirr*', 'beep boop'],
  cat: ['meow', 'prrrr', 'mrrp?'],
  dog: ['woof!', '*wags tail*', 'arf!'],
  rabbit: ['*wiggles nose*', '*happy hop*', '*sniff sniff*'],
};

export type BotLineKind = keyof typeof BOT_LINES;
