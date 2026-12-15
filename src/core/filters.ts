import type { LibraryItem, MediaKind } from './media';

export type KindFilter = 'all' | MediaKind;

export type Filter = {
  kind: KindFilter;
  /** A month as `YYYY-MM`, or null for every month. */
  month: string | null;
};

export const ALL_FILTER: Filter = { kind: 'all', month: null };

/** Reads a media type from a route parameter. Anything else gives null. */
export function parseMediaKind(value: unknown): MediaKind | null {
  return value === 'photo' || value === 'video' || value === 'screenshot' ? value : null;
}

/** Groups items by local calendar month, e.g. `2026-03`. Undated items get `unknown`. */
export function monthKey(creationTime: number | null): string {
  if (creationTime === null) return 'unknown';
  const date = new Date(creationTime);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function matchesFilter(item: LibraryItem, filter: Filter): boolean {
  if (filter.kind !== 'all' && item.kind !== filter.kind) return false;
  if (filter.month !== null && monthKey(item.creationTime) !== filter.month) return false;
  return true;
}

export function applyFilter(items: readonly LibraryItem[], filter: Filter): LibraryItem[] {
  return items.filter((item) => matchesFilter(item, filter));
}

export type MonthSummary = { month: string; total: number; unsorted: number };

/**
 * Lists the months that have items of the given kind, newest first, with how many items each
 * month has and how many are still unsorted.
 */
export function summarizeMonths(
  items: readonly LibraryItem[],
  kind: KindFilter,
  isSorted: (id: string) => boolean,
): MonthSummary[] {
  const byMonth = new Map<string, MonthSummary>();
  for (const item of items) {
    if (kind !== 'all' && item.kind !== kind) continue;
    const month = monthKey(item.creationTime);
    const summary = byMonth.get(month) ?? { month, total: 0, unsorted: 0 };
    summary.total += 1;
    if (!isSorted(item.id)) summary.unsorted += 1;
    byMonth.set(month, summary);
  }
  return [...byMonth.values()].sort((a, b) => {
    if (a.month === 'unknown') return 1;
    if (b.month === 'unknown') return -1;
    return b.month.localeCompare(a.month);
  });
}

export function countByKind(items: readonly LibraryItem[]): Record<KindFilter, number> {
  const counts: Record<KindFilter, number> = { all: 0, photo: 0, video: 0, screenshot: 0 };
  for (const item of items) {
    counts.all += 1;
    counts[item.kind] += 1;
  }
  return counts;
}

/**
 * Reads a month key back into numbers (`month` is 1 to 12), or null for `unknown`. The app turns
 * it into a label in the user's language; the core itself has no UI text.
 */
export function parseMonthKey(month: string): { year: number; month: number } | null {
  const match = /^(\d{4})-(\d{2})$/.exec(month);
  if (!match) return null;
  return { year: Number(match[1]), month: Number(match[2]) };
}

/** A duration as `m:ss`. Digits only, so it reads the same in every language. */
export function formatDuration(seconds: number | null): string {
  if (seconds === null) return '';
  const total = Math.round(seconds);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}
