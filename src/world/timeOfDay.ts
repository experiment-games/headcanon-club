/** The hour on the clock of the player's own device, from 0 to 24. */
export function getLocalHour(date: Date): number {
  return date.getHours() + date.getMinutes() / 60 + date.getSeconds() / 3600;
}

/** Writes an hour as on a digital clock, such as 18:30. */
export function formatHour(hour: number): string {
  // Rounded to seconds first, because a whole minute can be slightly too low as a fraction of an hour.
  const totalMinutes = Math.floor(Math.round(hour * 3600) / 60);
  const hours = String(Math.floor(totalMinutes / 60) % 24).padStart(2, '0');
  const minutes = String(totalMinutes % 60).padStart(2, '0');

  return `${hours}:${minutes}`;
}
