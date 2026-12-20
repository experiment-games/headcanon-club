import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { format, resolveConfig } from 'prettier';
import { createServer } from 'vite';

// Starts the files of a language, for the game and the website, or gives them the same keys as the English ones. It then
// says what is left to do.

/** @typedef {import('../src/languages/texts.ts').TextTree} TextTree */

const ROOT = resolve(import.meta.dirname, '..');
const SHOWN_PROBLEMS = 20;

/**
 * @param {string} folder
 * @param {string} code
 * @returns {TextTree}
 */
function readTexts(folder, code) {
  const path = resolve(ROOT, folder, `${code}.json`);

  return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {};
}

/**
 * @param {string} folder
 * @param {string} code
 * @param {TextTree} texts
 */
async function writeTexts(folder, code, texts) {
  const path = resolve(ROOT, folder, `${code}.json`);
  writeFileSync(path, await format(JSON.stringify(texts), { ...(await resolveConfig(path)), filepath: path }));
}

/**
 * @param {TextTree} tree
 * @returns {string[]}
 */
function listEmpty(tree, path = '') {
  return typeof tree === 'string'
    ? tree.trim()
      ? []
      : [`${path} is missing`]
    : Object.entries(tree).flatMap(([key, part]) => listEmpty(part, path ? `${path}.${key}` : key));
}

/** @param {string} code */
async function updateLanguage(code) {
  const server = await createServer({
    appType: 'custom',
    server: { middlewareMode: true, ws: false },
    logLevel: 'error',
  });

  try {
    const { fillFile, fillTree } = await server.ssrLoadModule('/src/languages/fillFile.ts');
    const { findTranslationProblems } = await server.ssrLoadModule('/src/languages/problems.ts');
    const { MAXIMUM_NAME_LENGTH } = await server.ssrLoadModule('/src/chat/names.ts');
    const game = fillFile(readTexts('src/languages', code));
    const site = fillTree(readTexts('site/languages', 'en'), readTexts('site/languages', code));
    await writeTexts('src/languages', code, game);
    await writeTexts('site/languages', code, site);

    const problems = [
      ...findTranslationProblems(game, MAXIMUM_NAME_LENGTH),
      ...listEmpty(site).map((problem) => `website: ${problem}`),
    ];
    console.log(
      [...problems.slice(0, SHOWN_PROBLEMS), `There are ${problems.length} problems in "${code}".`].join('\n'),
    );
  } finally {
    await server.close();
  }
}

const [code] = process.argv.slice(2);

if (/^[a-z]{2,3}(-[A-Z]{2})?$/.test(code ?? '') && code !== 'en') {
  await updateLanguage(code);
} else {
  console.error('Give the code of a language, such as: npm run language nl');
  process.exitCode = 1;
}
