import { describe, expect, it } from '@jest/globals';

import {
  ALL_FILTER,
  applyFilter,
  countByKind,
  describeFilter,
  formatDuration,
  monthKey,
  summarizeMonths,
} from '../filters';
import type { LibraryItem } from '../library';

const at = (y: number, m: number, d = 15) => new Date(y, m - 1, d, 12).getTime();

const items: LibraryItem[] = [
  { id: 'p1', kind: 'photo', creationTime: at(2026, 3), duration: null },
  { id: 'v1', kind: 'video', creationTime: at(2026, 3), duration: 75 },
  { id: 's1', kind: 'screenshot', creationTime: at(2026, 2), duration: null },
  { id: 'p2', kind: 'photo', creationTime: at(2025, 12), duration: null },
  { id: 'p3', kind: 'photo', creationTime: null, duration: null },
];

describe('monthKey', () => {
  it('uses the local calendar month', () => {
    expect(monthKey(at(2026, 3, 1))).toBe('2026-03');
    expect(monthKey(at(2025, 12, 31))).toBe('2025-12');
  });

  it('groups undated items as unknown', () => {
    expect(monthKey(null)).toBe('unknown');
  });
});

describe('applyFilter', () => {
  it('returns everything for the default filter', () => {
    expect(applyFilter(items, ALL_FILTER)).toHaveLength(items.length);
  });

  it('filters by kind', () => {
    expect(applyFilter(items, { kind: 'photo', month: null }).map((i) => i.id)).toEqual([
      'p1',
      'p2',
      'p3',
    ]);
  });

  it('filters by month and kind together', () => {
    expect(applyFilter(items, { kind: 'video', month: '2026-03' }).map((i) => i.id)).toEqual([
      'v1',
    ]);
    expect(applyFilter(items, { kind: 'all', month: '2026-03' }).map((i) => i.id)).toEqual([
      'p1',
      'v1',
    ]);
  });
});

describe('summarizeMonths', () => {
  it('lists months newest first with undated last, counting unsorted items', () => {
    const sorted = new Set(['p1']);
    expect(summarizeMonths(items, 'all', (id) => sorted.has(id))).toEqual([
      { month: '2026-03', total: 2, unsorted: 1 },
      { month: '2026-02', total: 1, unsorted: 1 },
      { month: '2025-12', total: 1, unsorted: 1 },
      { month: 'unknown', total: 1, unsorted: 1 },
    ]);
  });

  it('only counts the chosen kind', () => {
    expect(summarizeMonths(items, 'screenshot', () => false)).toEqual([
      { month: '2026-02', total: 1, unsorted: 1 },
    ]);
  });
});

describe('countByKind', () => {
  it('counts each kind and the total', () => {
    expect(countByKind(items)).toEqual({ all: 5, photo: 3, video: 1, screenshot: 1 });
  });
});

describe('describeFilter', () => {
  it('describes the default filter', () => {
    expect(describeFilter(ALL_FILTER)).toBe('All photos and videos');
  });

  it('names the kind and month', () => {
    expect(describeFilter({ kind: 'video', month: '2026-03' }, 'en-US')).toBe(
      'Videos · March 2026',
    );
  });
});

describe('formatDuration', () => {
  it('formats seconds as m:ss', () => {
    expect(formatDuration(75)).toBe('1:15');
    expect(formatDuration(4.6)).toBe('0:05');
    expect(formatDuration(null)).toBe('');
  });
});
