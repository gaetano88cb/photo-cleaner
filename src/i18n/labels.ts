import { parseMonthKey, type Filter, type KindFilter } from '@/core';

import type { Translator } from './translate';

/** Text for the core's values. The core stays free of UI text; this is where it gets words. */
export function kindLabel({ t }: Translator, kind: KindFilter): string {
  return t(`kinds.${kind}`);
}

/** A month key from the core (`2026-03`, or `unknown`) as a label, e.g. `March 2026`. */
export function monthLabel(translator: Translator, month: string): string {
  const parsed = parseMonthKey(month);
  if (!parsed) return translator.t('filters.noDate');
  return translator.formatMonth(parsed.year, parsed.month);
}

/** A short description of the filter for headers, e.g. `Videos · March 2026`. */
export function describeFilter(translator: Translator, filter: Filter): string {
  const parts: string[] = [];
  if (filter.kind !== 'all') parts.push(kindLabel(translator, filter.kind));
  if (filter.month !== null) parts.push(monthLabel(translator, filter.month));
  return parts.length ? parts.join(' · ') : translator.t('filters.everything');
}
