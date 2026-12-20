import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { leaveOutThemes } from '../themeChoices';
import { THEMES } from '../themes';
import { bram, findNearestBot, placeAt, player } from '../world/characters';
import { goToRoom } from '../world/rooms';
import { clubhouse } from '../world/state';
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
    expect(listRepliesTo('love_dragons', 'i_won')).toEqual([undefined, undefined]);
  });

  it('answers with what fits the phrase', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);

    expect(listRepliesTo('i_missed', 'i_won', 'potato', 'love_dragons')).toEqual([
      'comfort',
      'success',
      'laugh',
      'reaction',
    ]);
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
