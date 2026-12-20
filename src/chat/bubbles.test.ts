import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CATALOGUE } from '../furniture/catalogue';
import type { Activity, CloseUp } from '../play/activity';
import { play } from '../play/playState';
import { bram } from '../world/characters';
import { furnishPublicRooms } from '../world/publicRooms';
import { goToRoom } from '../world/rooms';
import { clubhouse, pirateCove } from '../world/state';
import { removeAllBubbles, showBubble, showPieceBubble } from './bubbles';

const layer = vi.hoisted(() => ({ append: vi.fn() }));

vi.mock('../ui/elements', () => ({ getElement: () => layer }));

function talk(): void {
  showBubble(bram, 'Hello!');
  const perch = pirateCove.furniture.find(({ type }) => type === 'parrotPerch')!;
  showPieceBubble(perch, CATALOGUE.parrotPerch.parrot!, 'Squawk!');
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal('document', { createElement: () => ({ style: {}, append: vi.fn(), remove: vi.fn() }) });
  furnishPublicRooms();
  goToRoom(clubhouse);
});

afterEach(() => {
  play.activity = null;
  removeAllBubbles();
  vi.unstubAllGlobals();
});

describe('what guests and parrots say', () => {
  it('shows in the room', () => {
    talk();

    expect(layer.append).toHaveBeenCalledTimes(2);
  });

  it('never covers the close-up of a game', () => {
    play.activity = { getCloseUp: () => ({}) as CloseUp } as Activity;
    talk();

    expect(layer.append).not.toHaveBeenCalled();
  });
});
