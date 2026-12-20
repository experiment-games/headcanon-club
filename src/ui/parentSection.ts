import type { IconName } from '../drawing/icons';

/** A part of the window for parents. */
export interface Section {
  id: 'club' | 'time' | 'insights' | 'copy' | 'code';
  name: string;
  icon: IconName;
  content: HTMLElement[];
}

/** A section, with what a parent filled in there but didn't save yet. */
export interface Choice<Value> {
  section: Section;
  getValue: () => Value;
}

/** Writes how long something took, in whole minutes. */
export function formatDuration(seconds: number): string {
  const minutes = Math.round(seconds / 60);

  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}
