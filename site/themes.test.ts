import { describe, expect, it } from 'vitest';
import { TOPICS } from '../src/chat/phrases';
import { PUBLIC_ROOMS } from '../src/world/publicRooms';
import { FIXED_TOPICS, OPEN_PLACES, THEMES } from './themes';

describe('what parents can leave out', () => {
  it('has every place in the club exactly once', () => {
    const places = [...OPEN_PLACES, ...THEMES.flatMap((theme) => theme.places)];

    expect(places.toSorted()).toEqual(PUBLIC_ROOMS.map(({ name }) => name).toSorted());
  });

  it('only has topics that exist, and none that are always on', () => {
    const topics = THEMES.flatMap((theme) => theme.topics);

    expect([...topics, ...FIXED_TOPICS].filter((topic) => !(topic in TOPICS))).toEqual([]);
    expect(topics.filter((topic) => FIXED_TOPICS.includes(topic))).toEqual([]);
  });
});
