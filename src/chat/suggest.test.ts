import { describe, expect, it } from 'vitest';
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
    ['want to pl', 'Want to play something?'],
    ['dnace', "Let's start a dance party!"],
  ])('understands "%s"', (text, expected) => {
    expect(suggestTexts(text)[0]).toBe(expected);
  });

  it('never suggests the opposite of something negative', () => {
    expect(suggestTexts('i hate this song')[0]).toBe("This song isn't for me.");
    expect(suggestTexts('i hate this song')).not.toContain('I love this song!');
  });

  it('always lets players ask for space', () => {
    expect(suggestTexts('leave me alone')).toContain("I'd like some space, please.");
  });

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
