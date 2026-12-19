/** Things bots say. "{name}" becomes the name of the player. */
export const BOT_LINES = {
  general: [
    'anyone made their own room yet? you pick the shape and colours',
    'the light in here at sunset is unreal',
    'who keeps moving the sofa',
    'someone start the jukebox!',
    'Dusty has cleaned this tile nine times today',
    'brb, checking on the fish',
    'is the arcade free?',
    'this lamp is doing a lot of work tonight',
    'this floor matches my shoes',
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
};

export type BotLineKind = keyof typeof BOT_LINES;
