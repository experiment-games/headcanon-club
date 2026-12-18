/** Seeded generator (mulberry32), for details that must look the same on every repaint. */
export function createRandom(seed: number): () => number {
  let state = seed >>> 0;

  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;

    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/** A whole number from 0 up to, but not including, the limit. */
export function randomBelow(limit: number): number {
  return Math.floor(Math.random() * limit);
}

export function pickRandom<Item>(items: readonly Item[]): Item {
  return items[randomBelow(items.length)];
}
