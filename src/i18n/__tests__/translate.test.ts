import { describe, expect, it } from '@jest/globals';

import { describeFilter, kindLabel, monthLabel } from '../labels';
import { createTranslator, pluralCategory, resolveLocale } from '../translate';

describe('resolveLocale', () => {
  it('uses the first preferred language the app has', () => {
    expect(resolveLocale(['fr-FR', 'it-IT', 'en-US'])).toEqual({ language: 'it', locale: 'it-IT' });
  });

  it('keeps the region for formatting', () => {
    expect(resolveLocale(['en-GB'])).toEqual({ language: 'en', locale: 'en-GB' });
  });

  it('falls back to English', () => {
    expect(resolveLocale(['ja-JP', null])).toEqual({ language: 'en', locale: 'en' });
    expect(resolveLocale([])).toEqual({ language: 'en', locale: 'en' });
  });
});

describe('t', () => {
  const en = createTranslator('en', 'en-US');
  const it_ = createTranslator('it', 'it-IT');

  it('fills in placeholders and formats numbers for the locale', () => {
    expect(en.t('swipe.progress', { sorted: 1200, total: 34000 })).toBe('1,200 of 34,000 sorted');
    // Italian groups digits from five on: 1200, but 34.000.
    expect(it_.t('swipe.progress', { sorted: 1200, total: 34000 })).toBe('1200 di 34.000 smistati');
  });

  it('picks plural forms', () => {
    expect(en.t('review.deleteButton', { count: 1 })).toBe('Delete 1 item');
    expect(en.t('review.deleteButton', { count: 2 })).toBe('Delete 2 items');
    expect(it_.t('review.deleteButton', { count: 1 })).toBe('Elimina 1 elemento');
    expect(it_.t('review.deleteButton', { count: 0 })).toBe('Elimina 0 elementi');
  });

  it('gives short month names for the calendar', () => {
    expect(en.formatMonthShort(1)).toBe('Jan');
    expect(it_.formatMonthShort(1)).toBe('Gen');
    expect(it_.formatMonthShort(9)).toBe('Set');
  });

  it('formats dates in the language', () => {
    const time = new Date(2026, 10, 14, 18, 42).getTime();
    expect(en.formatDate(time)).toBe('Nov 14, 2026');
    expect(it_.formatDate(time)).toBe('14 nov 2026');
  });

  it('formats months in the language, starting with a capital', () => {
    expect(monthLabel(en, '2026-03')).toBe('March 2026');
    expect(monthLabel(it_, '2026-03')).toBe('Marzo 2026');
    expect(monthLabel(it_, 'unknown')).toBe('Senza data');
  });

  it('names filters', () => {
    expect(kindLabel(it_, 'video')).toBe('Video');
    expect(describeFilter(en, { kind: 'all', month: null })).toBe('All photos and videos');
    expect(describeFilter(it_, { kind: 'screenshot', month: '2025-12' })).toBe(
      'Screenshot · Dicembre 2025',
    );
  });
});

describe('pluralCategory', () => {
  it('follows the language rules', () => {
    expect(pluralCategory('en', 1)).toBe('one');
    expect(pluralCategory('en', 5)).toBe('other');
    expect(pluralCategory('pl', 5)).toBe('many');
  });
});
