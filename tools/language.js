import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { format, resolveConfig } from 'prettier';
import { createServer } from 'vite';

// Starts the file of a language, or gives it the same keys as the English one. It then says what is left to do.

const SHOWN_PROBLEMS = 20;

async function updateLanguage(code) {
  const path = resolve(import.meta.dirname, `../src/languages/${code}.json`);
  const old = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {};
  const server = await createServer({
    appType: 'custom',
    server: { middlewareMode: true, ws: false },
    logLevel: 'error',
  });

  try {
    const { fillFile } = await server.ssrLoadModule('/src/languages/fillFile.ts');
    const { findTranslationProblems } = await server.ssrLoadModule('/src/languages/problems.ts');
    const { MAXIMUM_NAME_LENGTH } = await server.ssrLoadModule('/src/chat/names.ts');
    const translation = fillFile(old);
    const text = await format(JSON.stringify(translation), { ...(await resolveConfig(path)), filepath: path });
    writeFileSync(path, text);

    const problems = findTranslationProblems(translation, MAXIMUM_NAME_LENGTH);
    console.log([...problems.slice(0, SHOWN_PROBLEMS), `${path} has ${problems.length} problems.`].join('\n'));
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
