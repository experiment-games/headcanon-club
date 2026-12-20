import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { findFreePath, findGameFile } from './files.js';

const FOLDER = resolve('dist');

describe('the files of the game', () => {
  it('are found by their address', () => {
    expect(findGameFile(FOLDER, 'app://headcanon-club/play/index.html')).toBe(join(FOLDER, 'play', 'index.html'));
    expect(findGameFile(FOLDER, 'app://headcanon-club/a%20b.png?x#y')).toBe(join(FOLDER, 'a b.png'));
  });

  it.each(['..%2Fpackage.json', '..%5Cdist-other%5Cfile', 'play/%'])(
    'are never outside of their folder: %s',
    (path) => {
      const file = findGameFile(FOLDER, `app://headcanon-club/${path}`);

      expect(file === null || file.startsWith(join(FOLDER, '/'))).toBe(true);
    },
  );
});

describe('a copy of the game', () => {
  it('never takes the place of another one', () => {
    const taken = ['copy.json', 'copy (1).json'].map((name) => join(FOLDER, name));
    const findPath = (/** @type {string} */ name) => findFreePath(FOLDER, name, (path) => taken.includes(path));

    expect(findPath('other.json')).toBe(join(FOLDER, 'other.json'));
    expect(findPath('copy.json')).toBe(join(FOLDER, 'copy (2).json'));
  });
});
