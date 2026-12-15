import { describe, expect, it } from '@jest/globals';

import {
  ALL_FILTER,
  applyFilter,
  countByKind,
  formatDuration,
  groupByMonth,
  monthKey,
  parseMonthKey,
  parseMonthParam,
  summarizeMonths,
} from '../filters';
import type { LibraryItem } from '../media';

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
      { month: '2026-03', total: 2, unsorted: 1, preview: ['v1', 'p1'] },
      { month: '2026-02', total: 1, unsorted: 1, preview: ['s1'] },
      { month: '2025-12', total: 1, unsorted: 1, preview: ['p2'] },
      { month: 'unknown', total: 1, unsorted: 1, preview: ['p3'] },
    ]);
  });

  it('only counts the chosen kind', () => {
    expect(summarizeMonths(items, 'screenshot', () => false)).toEqual([
      { month: '2026-02', total: 1, unsorted: 1, preview: ['s1'] },
    ]);
  });

  it('previews a few items per month, unsorted ones first', () => {
    const many: LibraryItem[] = Array.from({ length: 8 }, (_, i) => ({
      id: `m${i}`,
      kind: 'photo',
      creationTime: at(2026, 5),
      duration: null,
    }));
    const sorted = new Set(['m0', 'm1', 'm2', 'm3']);
    const [may] = summarizeMonths(many, 'all', (id) => sorted.has(id));
    expect(may.preview).toEqual(['m4', 'm5', 'm6', 'm7', 'm0']);
  });
});

describe('groupByMonth', () => {
  it('keeps item order, months by first appearance, undated last', () => {
    const groups = groupByMonth([items[4], ...items]);
    expect(groups.map((g) => [g.month, g.items.map((i) => i.id)])).toEqual([
      ['2026-03', ['p1', 'v1']],
      ['2026-02', ['s1']],
      ['2025-12', ['p2']],
      ['unknown', ['p3', 'p3']],
    ]);
  });
});

describe('countByKind', () => {
  it('counts each kind and the total', () => {
    expect(countByKind(items)).toEqual({ all: 5, photo: 3, video: 1, screenshot: 1 });
  });
});

describe('parseMonthKey', () => {
  it('reads a month key back into numbers', () => {
    expect(parseMonthKey('2026-03')).toEqual({ year: 2026, month: 3 });
  });

  it('gives null for undated items', () => {
    expect(parseMonthKey('unknown')).toBeNull();
  });
});

describe('parseMonthParam', () => {
  it('accepts month keys only', () => {
    expect(parseMonthParam('2026-03')).toBe('2026-03');
    expect(parseMonthParam('unknown')).toBe('unknown');
    expect(parseMonthParam('2026-13')).toBeNull();
    expect(parseMonthParam(['2026-03'])).toBeNull();
    expect(parseMonthParam(undefined)).toBeNull();
  });
});

describe('formatDuration', () => {
  it('formats seconds as m:ss', () => {
    expect(formatDuration(75)).toBe('1:15');
    expect(formatDuration(4.6)).toBe('0:05');
    expect(formatDuration(null)).toBe('');
  });
});
