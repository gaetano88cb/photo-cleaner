import { useLocales } from 'expo-localization';
import { createContext, use, useMemo, type ReactNode } from 'react';

import { createTranslator, resolveLocale, type Translator } from './translate';

// English until a provider is mounted, so components also render on their own (e.g. in tests).
const I18nContext = createContext<Translator>(createTranslator('en'));

/**
 * Follows the device language: iOS lists the user's preferred languages (or the language picked
 * for this app in Settings), and the first one the app has wins. `useLocales` updates when the
 * list changes, and every screen re-renders in the new language.
 */
export function I18nProvider({ children }: { children: ReactNode }) {
  const locales = useLocales();
  const tags = locales.map((locale) => locale.languageTag);
  const key = tags.join(',');
  const translator = useMemo(() => {
    const { language, locale } = resolveLocale(key.split(','));
    return createTranslator(language, locale);
  }, [key]);
  return <I18nContext value={translator}>{children}</I18nContext>;
}

/** The translator for the current language: `const { t } = useI18n()`. */
export function useI18n(): Translator {
  return use(I18nContext);
}
