import { describe, expect, it, jest } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { I18nProvider, useI18n } from '../I18nProvider';

let mockTags = ['it-IT'];
jest.mock('expo-localization', () => ({
  useLocales: () => mockTags.map((languageTag) => ({ languageTag })),
}));

function Probe() {
  const { t, language } = useI18n();
  return <Text>{`${language}: ${t('review.deleteButton', { count: 3 })}`}</Text>;
}

describe('I18nProvider', () => {
  it('follows the phone language', async () => {
    await render(
      <I18nProvider>
        <Probe />
      </I18nProvider>,
    );
    expect(screen.getByText('it: Elimina 3 elementi')).toBeOnTheScreen();
  });

  it('uses English for a language the app does not have', async () => {
    mockTags = ['ja-JP'];
    await render(
      <I18nProvider>
        <Probe />
      </I18nProvider>,
    );
    expect(screen.getByText('en: Delete 3 items')).toBeOnTheScreen();
  });

  it('defaults to English without a provider', async () => {
    await render(<Probe />);
    expect(screen.getByText('en: Delete 3 items')).toBeOnTheScreen();
  });
});
