import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { leaveOutThemes } from '../themeChoices';
import { THEMES } from '../themes';
import { bram, findGuest, findNearestBot, placeAt, player } from '../world/characters';
import { goToRoom } from '../world/rooms';
import { clubhouse, grounds, room } from '../world/state';
import { BOT_LINES, pickBotLine } from './botLines';
import { showBotLine } from './bubbles';
import { playerSay } from './playerSay';
import { PHRASES } from './suggest';

vi.mock('./bubbles', () => ({ showBubble: vi.fn(), showBotLine: vi.fn(), showPieceBubble: vi.fn() }));

/** What the guests answer with, if they let everything pass that they can. */
function listRepliesTo(...ids: string[]): (string | undefined)[] {
  return ids.map((id) => {
    vi.mocked(showBotLine).mockClear();
    playerSay(id);
    vi.runAllTimers();

    return vi.mocked(showBotLine).mock.calls[0]?.[1];
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  goToRoom(clubhouse);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  leaveOutThemes([]);
});

describe('a guest', () => {
  it('always answers a question, a greeting and someone who asks them to stop', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.99);

    expect(listRepliesTo('stop', 'space', 'dislike', 'no')).toEqual(Array(4).fill('boundary'));
    expect(listRepliesTo('hi', 'back', 'bye')).toEqual(['greeting', 'greeting', 'goodbye']);
    expect(listRepliesTo('you_new', 'how_are', 'help_me')).toEqual(['answer', 'wellbeing', 'help']);
    expect(listRepliesTo('hungry', 'i_won')).toEqual([undefined, undefined]);
  });

  it('answers with what fits the phrase', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);

    expect(listRepliesTo('i_missed', 'i_won', 'potato', 'hungry')).toEqual(['comfort', 'success', 'laugh', 'reaction']);
  });

  it('is kind to who is unsure, glad or looking for a seat', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);

    expect(listRepliesTo('confused', 'dont_know', 'not_sure', 'rephrase')).toEqual(Array(4).fill('comfort'));
    expect(listRepliesTo('wow', 'yay', 'cool', 'surprise')).toEqual(Array(4).fill('admiration'));
    expect(listRepliesTo('seat_free')).toEqual(['seat']);
  });

  it('leaves it to Dusty to answer what is for Dusty, when Dusty is there', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);

    expect(listRepliesTo('dusty_hi')).toEqual(['vacuum']);
    expect(vi.mocked(showBotLine).mock.calls[0][0]).toBe(findGuest('Dusty'));

    goToRoom(grounds);
    expect(listRepliesTo('dusty_hi')).toEqual(['reaction']);
  });

  it('leaves it to Bram to answer a thank you for Bram', () => {
    const otherGuest = room.characters.find(
      ({ kind, isPlayer, name }) => kind === 'avatar' && !isPlayer && name !== 'Bram',
    )!;
    placeAt(player, { x: otherGuest.x, y: otherGuest.y });
    expect(findNearestBot()).toBe(otherGuest);

    expect(listRepliesTo('thanks_bram')).toEqual(['thanks']);
    expect(vi.mocked(showBotLine).mock.calls[0][0]).toBe(bram);
  });

  it('only laughs about something silly', () => {
    const phrases = [...PHRASES.values()].filter(({ reply }) => BOT_LINES[reply].includes('haha'));

    expect(phrases.length).toBeGreaterThan(0);
    expect(phrases.filter(({ topic }) => topic !== 'fun')).toEqual([]);
  });

  it('never talks about themselves as if they were someone else', () => {
    placeAt(player, { x: bram.x, y: bram.y });
    expect(findNearestBot()).toBe(bram);

    const listAnswers = (name: string) => Array.from({ length: 200 }, () => pickBotLine('answer', name));
    expect(listAnswers('Bram').filter((line) => line.includes('Bram'))).toEqual([]);
    expect(listAnswers('Bramble').some((line) => line.includes('Bram'))).toBe(true);
  });

  it('has a reply to everything, whatever parents leave out', () => {
    leaveOutThemes(THEMES.map(({ id }) => id));
    const kinds = new Set([...PHRASES.values()].map(({ reply }) => reply));

    for (const kind of kinds) {
      const said = new Set(Array.from({ length: 200 }, () => pickBotLine(kind)));
      expect(said.size, kind).toBe(BOT_LINES[kind].length);
    }
  });
});
