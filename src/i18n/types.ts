/**
 * Types that keep every translation in step with the English messages.
 *
 * English (`messages/en.ts`) is the source of truth. Its shape becomes `Messages`, which every
 * other language must match exactly, so a missing or misspelled key is a type error. `t()` only
 * accepts keys that exist and asks for exactly the `{placeholders}` the English text uses.
 */

/** The plural categories of `Intl.PluralRules`, e.g. `one` and `other` in English. */
export type PluralCategory = 'zero' | 'one' | 'two' | 'few' | 'many' | 'other';

/**
 * A text that depends on a number. `other` is required; a language adds the categories its
 * grammar needs (Italian and English use `one`, Polish also `few` and `many`).
 */
export type Plural = { [C in Exclude<PluralCategory, 'other'>]?: string } & { other: string };

type Tree = { [key: string]: string | Plural | Tree };

/** The same tree as the English messages, with every text widened to any string. */
export type MessagesShape<T> = {
  [K in keyof T]: T[K] extends string
    ? string
    : T[K] extends { other: string }
      ? Plural
      : MessagesShape<T[K]>;
};

/** Every dotted path to a text, e.g. `dashboard.title`. */
export type MessageKey<T> = {
  [K in keyof T & string]: T[K] extends string | { other: string } ? K : `${K}.${MessageKey<T[K]>}`;
}[keyof T & string];

/** The text (or plural forms) at a dotted path. */
export type MessageAt<T, P extends string> = P extends `${infer Head}.${infer Rest}`
  ? Head extends keyof T
    ? MessageAt<T[Head], Rest>
    : never
  : P extends keyof T
    ? T[P]
    : never;

/** The `{name}` placeholders in a text, e.g. `'{sorted} of {total}'` gives `'sorted' | 'total'`. */
type Placeholders<S> = S extends `${string}{${infer Name}}${infer Rest}`
  ? Name | Placeholders<Rest>
  : never;

type PlaceholdersOf<M> = M extends string
  ? Placeholders<M>
  : M extends Plural
    ? Placeholders<M[keyof M]> | 'count'
    : never;

export type ParamValue = string | number;

/** The values a text needs. Plural texts always need `count`, a number. */
export type ParamsOf<M> = [PlaceholdersOf<M>] extends [never]
  ? undefined
  : { [P in PlaceholdersOf<M>]: P extends 'count' ? number : ParamValue };

export type { Tree };
