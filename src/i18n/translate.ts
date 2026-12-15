import { DEFAULT_LANGUAGE, LANGUAGES, MESSAGES, type Language } from './messages';
import type { en } from './messages/en';
import type { MessageAt, MessageKey, ParamsOf, ParamValue, Plural, PluralCategory } from './types';

type Source = typeof en;
export type TranslationKey = MessageKey<Source>;

/** `t('swipe.title')`, or `t('swipe.progress', { sorted: 3, total: 10 })` when the text has values. */
export type Translate = <K extends TranslationKey>(
  key: K,
  ...params: ParamsOf<MessageAt<Source, K>> extends undefined
    ? []
    : [params: ParamsOf<MessageAt<Source, K>>]
) => string;

export type Translator = {
  /** The language the texts are in, e.g. `it`. */
  language: Language;
  /** The locale numbers and dates are formatted for, e.g. `it-IT`. */
  locale: string;
  t: Translate;
  formatNumber: (value: number) => string;
  /** A calendar month, e.g. `March 2026` or `Marzo 2026`. `month` is 1 to 12. */
  formatMonth: (year: number, month: number) => string;
  /** A month's short name for a calendar, e.g. `Jan` or `Gen`. `month` is 1 to 12. */
  formatMonthShort: (month: number) => string;
  /** A day with a short month, e.g. `Nov 14, 2026` or `14 nov 2026`, from epoch milliseconds. */
  formatDate: (time: number) => string;
};

/**
 * Picks the first of the device's preferred languages that the app has, in order, so someone
 * who prefers French then Italian gets Italian. The matching tag (e.g. `it-CH`) is kept as the
 * locale for numbers and dates. With no match, everything is in English.
 */
export function resolveLocale(preferred: readonly (string | null | undefined)[]): {
  language: Language;
  locale: string;
} {
  for (const tag of preferred) {
    if (!tag) continue;
    const code = tag.toLowerCase().split(/[-_]/)[0];
    const language = LANGUAGES.find((candidate) => candidate === code);
    if (language) return { language, locale: tag.replace('_', '-') };
  }
  return { language: DEFAULT_LANGUAGE, locale: DEFAULT_LANGUAGE };
}

/**
 * The plural category of a number. Uses `Intl.PluralRules` where the JavaScript engine has it,
 * and otherwise the one / other rule that English and Italian share.
 */
export function pluralCategory(locale: string, count: number): PluralCategory {
  if (typeof Intl !== 'undefined' && typeof Intl.PluralRules === 'function') {
    try {
      return new Intl.PluralRules(locale).select(count);
    } catch {
      // An unknown locale: fall through.
    }
  }
  return count === 1 ? 'one' : 'other';
}

function lookup(messages: unknown, key: string): string | Plural | undefined {
  let node: unknown = messages;
  for (const part of key.split('.')) {
    if (typeof node !== 'object' || node === null) return undefined;
    node = (node as Record<string, unknown>)[part];
  }
  if (typeof node === 'string') return node;
  if (typeof node === 'object' && node !== null && 'other' in node) return node as Plural;
  return undefined;
}

const DATE_OPTIONS: Intl.DateTimeFormatOptions = {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
};

/**
 * Builds the translator for a language. `locale` is the full device locale for formatting
 * (it keeps regional number styles, e.g. `de-CH`); it falls back to the language itself.
 */
export function createTranslator(language: Language, locale: string = language): Translator {
  let numberFormat: Intl.NumberFormat;
  try {
    numberFormat = new Intl.NumberFormat(locale);
  } catch {
    numberFormat = new Intl.NumberFormat(language);
  }
  const formatNumber = (value: number) => numberFormat.format(value);

  const format = (value: ParamValue) => (typeof value === 'number' ? formatNumber(value) : value);

  const t = ((key: string, params?: Record<string, ParamValue>) => {
    const message = lookup(MESSAGES[language], key) ?? lookup(MESSAGES[DEFAULT_LANGUAGE], key);
    if (message === undefined) return key;
    let text: string;
    if (typeof message === 'string') {
      text = message;
    } else {
      const count = Number(params?.count ?? 0);
      text = message[pluralCategory(locale, count)] ?? message.other;
    }
    return text.replace(/\{(\w+)\}/g, (whole, name: string) =>
      params && name in params ? format(params[name]) : whole,
    );
  }) as Translate;

  let monthFormat: Intl.DateTimeFormat;
  try {
    monthFormat = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' });
  } catch {
    monthFormat = new Intl.DateTimeFormat(language, { month: 'long', year: 'numeric' });
  }
  // Italian and others write month names in lower case; as a label it starts with a capital.
  const formatMonth = (year: number, month: number) => {
    const text = monthFormat.format(new Date(year, month - 1, 1));
    return text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);
  };

  let dateFormat: Intl.DateTimeFormat;
  try {
    dateFormat = new Intl.DateTimeFormat(locale, DATE_OPTIONS);
  } catch {
    dateFormat = new Intl.DateTimeFormat(language, DATE_OPTIONS);
  }
  const formatDate = (time: number) => dateFormat.format(new Date(time));

  let shortMonthFormat: Intl.DateTimeFormat;
  try {
    shortMonthFormat = new Intl.DateTimeFormat(locale, { month: 'short' });
  } catch {
    shortMonthFormat = new Intl.DateTimeFormat(language, { month: 'short' });
  }
  const formatMonthShort = (month: number) => {
    const text = shortMonthFormat.format(new Date(2000, month - 1, 1)).replace(/\.$/, '');
    return text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);
  };

  return { language, locale, t, formatNumber, formatMonth, formatMonthShort, formatDate };
}
