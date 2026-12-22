import { describe, expect, it } from 'vitest';
import { ACTIVITIES } from '../play/activityList';
import { PUBLIC_ROOMS } from '../world/publicRooms';
import { TOPICS } from './phrases';
import { findExactPhrase, PHRASES, suggestPhrases } from './suggest';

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
    ['detective', "Let's find out who borrowed it!"],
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
    ['boat with me', 'I love the little boat!'],
    ['i have to leave', 'I have to go now.'],
    ['level 3', 'Pick the level you like!'],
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
    ['cool booth', 'I love the blue phone booth!'],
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

  it.each(['you suck', 'you are stupid', 'shut up', 'kill yourself', 'sexy', 'naked', 'shit', 'fuck you'])(
    'finds nothing for something rude, such as "%s"',
    (text) => {
      expect(suggestTexts(text)).toEqual([]);
    },
  );
});

describe('findExactPhrase', () => {
  it('ignores case and punctuation', () => {
    expect(findExactPhrase('HOW ARE YOU')?.text).toBe('How are you?');
  });

  it('does not accept anything else', () => {
    expect(findExactPhrase('How are you today?')).toBeUndefined();
  });
});
