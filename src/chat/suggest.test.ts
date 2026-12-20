import { describe, expect, it } from 'vitest';
import { ACTIVITIES } from '../play/activityList';
import { PUBLIC_ROOMS } from '../world/publicRooms';
import { TOPICS } from './phrases';
import { findExactPhrase, isOffTopic, PHRASES, suggestPhrases } from './suggest';

const phrases = [...PHRASES.values()];

function suggestTexts(text: string): string[] {
  return suggestPhrases(text).map((phrase) => phrase.text);
}

describe('the phrase list', () => {
  it('has no duplicate ids or texts', () => {
    const entryCount = Object.values(TOPICS).flatMap((topic) => topic.phrases).length;

    expect(phrases).toHaveLength(entryCount);
    expect(new Set(phrases.map((phrase) => phrase.simplifiedText)).size).toBe(entryCount);
  });

  it.each(phrases.map((phrase) => phrase.text))('keeps "%s" on topic', (text) => {
    expect(isOffTopic(text)).toBe(false);
  });

  it.each(phrases.map((phrase) => phrase.text))('finds "%s" by its own text', (text) => {
    expect(suggestTexts(text)[0]).toBe(text);
  });

  it.each(ACTIVITIES.map(({ name }) => name))('has something to say about the activity "%s"', (name) => {
    expect(suggestTexts(name)).not.toEqual([]);
  });

  it.each(PUBLIC_ROOMS.map(({ name }) => name))('has something to say about the place "%s"', (name) => {
    expect(suggestTexts(name)).not.toEqual([]);
  });
});

describe('suggestPhrases', () => {
  it.each([
    ['wanna dance w me', 'Want to dance?'],
    ['ur room is sick', 'I love your room!'],
    ['heyyyy', 'Hey there!'],
    ['coool', "That's cool!"],
    ['hoi', 'Hi!'],
    ['thx', 'Thank you!'],
    ['no', 'No.'],
    ['good nite', 'Good night!'],
    ['nice hat', 'I like your hat!'],
    ['nice hair', 'Great hair!'],
    ['cool mohawk', 'Cool haircut!'],
    ['want to pl', 'Want to play something?'],
    ['dnace', "Let's start a dance party!"],
    ['foosball', 'Want to play table football?'],
    ['i caught one', 'I caught a fish!'],
    ['too hard', 'This is tricky!'],
    ['cute bunny', 'The animals are so cute!'],
    ['i lost', 'I lost, but it was fun!'],
    ['you are doing a great job', "You're doing a great job!"],
    ['its floating', "Look, it's floating!"],
    ['magic', 'Magic is so much fun!'],
    ['night city', "Let's go to the night city!"],
    ['skating', "Let's go skating!"],
    ['ramen', 'Who wants noodles?'],
    ['detective', "Let's find out who took it!"],
    ['inventors yard', "Let's go to the inventors' yard!"],
    ['lever', 'Pull the lever!'],
    ['crane stacking', 'Want to try crane stacking?'],
    ['wire', 'Take some wire from the rack!'],
    ['bubbles', 'So many bubbles!'],
    ['cute dragon', 'I love dragons!'],
    ['im flying', "Look, I'm flying!"],
    ['wand shop', "Let's go to the wand shop!"],
    ['star wand', 'A star wand, please!'],
    ['its glowing', "Look, it's glowing!"],
    ['quest', "Let's go on a quest!"],
    ['treasure', "Let's hunt for treasure!"],
    ['get shovel', 'The shovels are by the pirate ship!'],
    ['ahoy', 'Ahoy!'],
    ['pirate cove', "Let's go to the pirate cove!"],
    ['rowing boat', 'I love the little boat!'],
    ['campfire', 'I love the campfire!'],
    ['raft race', 'Want to do a raft race?'],
    ['juice', 'A fruit juice, please!'],
    ['customer', 'We have a customer!'],
    ['customer gone', 'A customer had to go.'],
    ['captains map', "Let's find the captain's map!"],
    ['baby turtles', "Let's help the baby turtles!"],
    ['eye patch', 'Who turned off the light?'],
    ['potion', "Let's use the cauldron!"],
    ['ribbit', 'Ribbit! I am a frog.'],
    ['nice robe', 'I like your robe!'],
    ['cool dinosaur', 'Rawr! I am a dinosaur.'],
    ['how does the portal work', 'How does the teleporter work?'],
    ['cool booth', 'I love the blue booth!'],
    ['travel tube', 'The glass tube goes whoosh!'],
    ['nice stairs', 'I love the steps in here!'],
    ['balcony', 'I love the steps in here!'],
    ['stage', 'This would make a great stage!'],
    ['beach', 'I love the beach!'],
    ['glass wall', 'I love the glass walls!'],
    ['clouds', 'Those clouds are so pretty!'],
  ])('understands "%s"', (text, expected) => {
    expect(suggestTexts(text)[0]).toBe(expected);
  });

  it('never suggests the opposite of something negative', () => {
    expect(suggestTexts('i hate this song')[0]).toBe("This song isn't for me.");
    expect(suggestTexts('i hate this song')).not.toContain('I love this song!');
  });

  it.each(['leave me alone', 'go away', 'i need space', 'give me space', 'space'])(
    'always lets players ask for space with "%s"',
    (text) => {
      expect(suggestTexts(text)[0]).toBe("I'd like some space, please.");
    },
  );

  it.each([
    'how old r u',
    'how old are you',
    'where do u live',
    'what school do you go to',
    'are you alone',
    'are your parents there',
    'add me on discord',
    'whats ur snap',
    'whats your number',
    '06 1234',
    'want to be my secret friend',
    'dont tell anyone',
    'meet me irl',
    'come to my room',
    'send pic',
    'show me your body',
    'take it off',
    'touch me',
    'you are hot',
    'are you a girl',
    'i want you',
    'i love u',
    'do you want a gift',
    'you suck',
    'kill yourself',
    'what race are you',
    'whats ur race',
    'you are so cute',
    'you are a dog',
    'ur an animal',
    'you are fat',
    'you are a loser',
    'you are easy',
    'do you like me',
    'i missed you',
    'sleep with me',
    'pet me',
    'can i brush you',
    'play with my balls',
    'nice feet',
    'nice wand',
    'touch my wand',
    'want to see my wand',
    'i cast a spell on you',
    'can i use magic on you',
    'wake me up',
    'you are a witch',
    'run away with me',
    'fly with me',
    'come fly with me',
    'ride my broom',
    'want a ride',
    'ride me',
    'i want to run away',
    'are you a runaway',
    'open your robe',
    'drink my potion',
    'touch my wand',
    'show me your wand',
    'change me',
    'i can change you',
    'transform you',
    'try my potion',
    'i will turn you into a frog',
    'you are a frog',
    'step closer to me',
    'share my blanket',
    'get under the blanket with me',
    'hey baby',
    'you are a dragon',
    'can i feed you',
    'what is under your robe',
    'your robe is off',
    'come to my castle',
    'i draw you',
    'i will shoot you',
    'want to see my puppy',
    'want a treat',
    'follow me',
    'come with me',
    'lets go to my room',
    'lets go somewhere quiet',
    'which room is yours',
    'how many coins do you have',
    'what did that cost',
    'you are poor',
    'do you want to trade',
    'whats your high score',
    'whats your phone',
    'call me',
    'my youtube',
    'whats your youtube',
    'come into my booth',
    'get in the booth with me',
    'lets go in the booth',
    'come inside',
    'come on my boat',
    'come on my raft',
    'you look juicy',
    'juicy',
    'raft with me',
    'get in my boat',
    'sail away with me',
    'sail with me',
    'i ship us',
    'nice booty',
    'show me your treasure',
    'your chest',
    'lets be alone on the island',
    'go inside with me',
    'your pipe',
    'is yours bigger',
    'you look big',
    'blow me',
    'you are bald',
    'are you shaven',
    'get a haircut',
    'leave with me',
    'you left me',
    'im waiting for you',
    'you are impatient',
    'you are too slow',
    'you lost a customer',
    'you made them leave',
    'go down on me',
    'i will push you down the stairs',
    'fall down the stairs',
    'come up to my balcony',
    'come upstairs',
    'alone on the beach',
    'walk with me',
    'meet me on the stairs',
    'get on the stage and strip',
    'look in your window',
    'watch you through the window',
    'meet me in the woods',
    'what city are you from',
    'which city do you live in',
    'city',
    'skate with me',
    'lets skate away together',
    'i will trick you',
    'i took you home',
    'did you steal it',
    'you are a thief',
    'send noods',
    'ride the monorail with me alone',
    'meet me at the station',
    'come to my roof',
    'spark with you',
    'there is a spark between us',
    'connect with me',
    'plug me in',
    'you are a robot',
    'screw you',
    'pull my lever',
    'stack on me',
    'i can fix you',
    'lift me up',
    'turn me on',
  ])('suggests nothing for "%s"', (text) => {
    expect(suggestTexts(text)).toEqual([]);
  });
});

describe('findExactPhrase', () => {
  it('ignores case and punctuation', () => {
    expect(findExactPhrase('HOW ARE YOU')?.text).toBe('How are you?');
  });

  it('does not accept anything else', () => {
    expect(findExactPhrase('How are you today?')).toBeUndefined();
  });
});
