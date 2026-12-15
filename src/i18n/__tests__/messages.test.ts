import { describe, expect, it } from '@jest/globals';

import { DEFAULT_LANGUAGE, LANGUAGES, MESSAGES } from '../messages';
import type { Plural } from '../types';

type Entry = { kind: 'text'; placeholders: string[] } | { kind: 'plural'; forms: Plural };

const isPlural = (value: unknown): value is Plural =>
  typeof value === 'object' && value !== null && 'other' in value;

const placeholders = (text: string) =>
  [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();

/** Every text in a language, by dotted key. */
function flatten(tree: object, prefix = ''): Map<string, Entry> {
  const entries = new Map<string, Entry>();
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') {
      entries.set(path, { kind: 'text', placeholders: placeholders(value) });
    } else if (isPlural(value)) {
      entries.set(path, { kind: 'plural', forms: value });
    } else {
      for (const [k, v] of flatten(value as object, path)) entries.set(k, v);
    }
  }
  return entries;
}

/**
 * Plural forms a language may leave out, falling back to `other`. Italian `many` is only for
 * exact millions ("1 milione di foto"); written with digits, `other` reads right.
 */
const OPTIONAL_FORMS: Partial<Record<string, string[]>> = { it: ['many'] };

const source = flatten(MESSAGES[DEFAULT_LANGUAGE]);
const others = LANGUAGES.filter((language) => language !== DEFAULT_LANGUAGE);

describe('translations', () => {
  it('include at least one language besides English', () => {
    expect(others.length).toBeGreaterThan(0);
  });

  describe.each(others)('%s', (language) => {
    const target = flatten(MESSAGES[language]);

    // The type checker already enforces this; the test also covers a file edited as plain JS.
    it('has exactly the same keys as English', () => {
      expect([...target.keys()].sort()).toEqual([...source.keys()].sort());
    });

    it('uses the same placeholders as English', () => {
      for (const [key, entry] of source) {
        const translated = target.get(key);
        if (entry.kind === 'text') {
          expect({
            key,
            placeholders: translated?.kind === 'text' && translated.placeholders,
          }).toEqual({ key, placeholders: entry.placeholders });
        } else {
          expect({ key, kind: translated?.kind }).toEqual({ key, kind: 'plural' });
          if (translated?.kind !== 'plural') continue;
          const expected = placeholders(entry.forms.other).filter((name) => name !== 'count');
          for (const form of Object.values(translated.forms)) {
            const used = placeholders(form ?? '').filter((name) => name !== 'count');
            expect({ key, used }).toEqual({ key, used: expected });
          }
        }
      }
    });

    it("has every plural form the language's grammar needs", () => {
      const all: string[] = new Intl.PluralRules(language).resolvedOptions().pluralCategories;
      const needed = all.filter((category) => !OPTIONAL_FORMS[language]?.includes(category));
      for (const [key, entry] of target) {
        if (entry.kind !== 'plural') continue;
        for (const form of Object.keys(entry.forms)) {
          expect({ key, form, known: all.includes(form) }).toEqual({ key, form, known: true });
        }
        for (const category of needed) {
          expect({ key, category, has: category in entry.forms }).toEqual({
            key,
            category,
            has: true,
          });
        }
      }
    });

    it('translates something (not a copy of English)', () => {
      const same = [...target].filter(([key, entry]) => {
        const english = source.get(key);
        return JSON.stringify(entry) === JSON.stringify(english);
      });
      expect(same.length).toBeLessThan(target.size);
    });
  });
});
