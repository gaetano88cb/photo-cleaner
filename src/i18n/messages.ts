import { en } from './messages/en';
import { it } from './messages/it';
import type { MessagesShape } from './types';

/** The shape every language must have: the English messages, with any text. */
export type Messages = MessagesShape<typeof en>;

/**
 * Every language the app speaks. To add one: copy `messages/en.ts` to `messages/<code>.ts`,
 * translate it, add it here, and add the code to `supportedLocales` and `locales` in app.json
 * (with a `locales/<code>.json` for the iOS permission text).
 */
export const MESSAGES = { en, it } satisfies Record<string, Messages>;

export type Language = keyof typeof MESSAGES;

export const DEFAULT_LANGUAGE: Language = 'en';

export const LANGUAGES = Object.keys(MESSAGES) as Language[];
