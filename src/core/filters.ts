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

/** Reads a month key (`2026-03`, or `unknown`) from a route parameter. Anything else gives null. */
export function parseMonthParam(value: unknown): string | null {
  if (value === 'unknown') return value;
  return typeof value === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(value) ? value : null;
}

export function matchesFilter(item: LibraryItem, filter: Filter): boolean {
  if (filter.kind !== 'all' && item.kind !== filter.kind) return false;
  if (filter.month !== null && monthKey(item.creationTime) !== filter.month) return false;
  return true;
}

export function applyFilter(items: readonly LibraryItem[], filter: Filter): LibraryItem[] {
  return items.filter((item) => matchesFilter(item, filter));
}

export type MonthSummary = {
  month: string;
  total: number;
  unsorted: number;
  /** Up to `MONTH_PREVIEW_SIZE` ids to show for the month: unsorted ones first, in library order. */
  preview: string[];
};

export const MONTH_PREVIEW_SIZE = 5;

/**
 * Lists the months that have items of the given kind, newest first, with how many items each
 * month has, how many are still unsorted, and a few ids to show as its preview.
 */
export function summarizeMonths(
  items: readonly LibraryItem[],
  kind: KindFilter,
  isSorted: (id: string) => boolean,
): MonthSummary[] {
  const byMonth = new Map<string, MonthSummary & { sortedPreview: string[] }>();
  for (const item of items) {
    if (kind !== 'all' && item.kind !== kind) continue;
    const month = monthKey(item.creationTime);
    let summary = byMonth.get(month);
    if (!summary) {
      summary = { month, total: 0, unsorted: 0, preview: [], sortedPreview: [] };
      byMonth.set(month, summary);
    }
    summary.total += 1;
    const sorted = isSorted(item.id);
    if (!sorted) summary.unsorted += 1;
    const sample = sorted ? summary.sortedPreview : summary.preview;
    if (sample.length < MONTH_PREVIEW_SIZE) sample.push(item.id);
  }
  const summaries = [...byMonth.values()].map(({ sortedPreview, ...summary }) => ({
    ...summary,
    preview: [...summary.preview, ...sortedPreview].slice(0, MONTH_PREVIEW_SIZE),
  }));
  return summaries.sort((a, b) => {
    if (a.month === 'unknown') return 1;
    if (b.month === 'unknown') return -1;
    return b.month.localeCompare(a.month);
  });
}

export type MonthGroup<T> = { month: string; items: T[] };

/**
 * Splits items into calendar months, keeping their order: months come in the order their first
 * item appears (newest first for a library sorted by date), with undated items last.
 */
export function groupByMonth<T extends LibraryItem>(items: readonly T[]): MonthGroup<T>[] {
  const groups = new Map<string, MonthGroup<T>>();
  for (const item of items) {
    const month = monthKey(item.creationTime);
    let group = groups.get(month);
    if (!group) {
      group = { month, items: [] };
      groups.set(month, group);
    }
    group.items.push(item);
  }
  const unknown = groups.get('unknown');
  groups.delete('unknown');
  return unknown ? [...groups.values(), unknown] : [...groups.values()];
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
