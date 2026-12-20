// Keeps a copy of the game as a file on the device, and reads one again. Nothing of it goes over the internet.

const FILE_TYPE = 'application/json';

/** How long the browser gets to save the file before it is cleaned up, in milliseconds. */
const CLEAN_UP_DELAY = 60_000;

/** Has the day in it, so that the newest copy is easy to find. */
function createFileName(day: Date): string {
  const parts = [day.getFullYear(), day.getMonth() + 1, day.getDate()];

  return `headcanon-club-${parts.map((part) => String(part).padStart(2, '0')).join('-')}.json`;
}

export function downloadCopy(copy: string): void {
  const address = URL.createObjectURL(new Blob([copy], { type: FILE_TYPE }));
  const link = document.createElement('a');
  link.href = address;
  link.download = createFileName(new Date());
  link.click();
  setTimeout(() => URL.revokeObjectURL(address), CLEAN_UP_DELAY);
}

/** Lets someone pick a file, and passes on what is in it. Nothing happens if they change their mind. */
export function pickCopy(onPick: (copy: string) => void): void {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = `.json,${FILE_TYPE}`;

  input.onchange = async () => {
    const text = await input.files?.[0]?.text().catch(() => '');

    if (text !== undefined) {
      onPick(text);
    }
  };

  input.click();
}
