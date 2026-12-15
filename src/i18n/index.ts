/**
 * The app's texts in every language it speaks, following the device language.
 * See `messages/en.ts` for the texts and README "Languages" for adding a language.
 */
export { I18nProvider, useI18n } from './I18nProvider';
export { describeFilter, kindLabel, monthLabel } from './labels';
export { DEFAULT_LANGUAGE, LANGUAGES, MESSAGES, type Language, type Messages } from './messages';
export {
  createTranslator,
  pluralCategory,
  resolveLocale,
  type Translate,
  type TranslationKey,
  type Translator,
} from './translate';
