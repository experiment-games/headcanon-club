import { loadLanguage } from './languages/language';
import { fillPage } from './languages/fillPage';

// The rest of the game looks up its texts while it loads, so the language comes first.

async function start(): Promise<void> {
  await loadLanguage();
  fillPage();
  await import('./main');
}

void start();
