import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { I18nProvider, useI18n } from '@/i18n';
import { clearImageDiskCache } from '@/platform';
import { LibraryProvider } from '@/state/LibraryContext';
import { COLORS } from '@/theme/colors';
import { FONT_ASSETS, FONTS } from '@/theme/fonts';

export default function RootLayout() {
  useEffect(() => {
    void clearImageDiskCache();
  }, []);

  // The fonts are bundled with the app, so this takes a moment. If one fails, carry on with
  // the system font rather than a blank screen.
  const [fontsLoaded, fontError] = useFonts(FONT_ASSETS);
  if (!fontsLoaded && !fontError) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <I18nProvider>
        <LibraryProvider>
          <Screens />
        </LibraryProvider>
      </I18nProvider>
      <StatusBar style="auto" />
    </GestureHandlerRootView>
  );
}

function Screens() {
  const { t } = useI18n();
  return (
    <>
      {/*
          On iOS 26 the default header is a see-through Liquid Glass bar that content slides
          under. These screens are not scroll views, so keep the header solid and lay content
          out below it.
        */}
      <Stack
        screenOptions={{
          headerTransparent: false,
          headerTitleStyle: { fontFamily: FONTS.displayBold },
        }}
      >
        <Stack.Screen
          name="index"
          options={{
            title: t('appName'),
            headerLargeTitle: true,
            headerLargeTitleShadowVisible: false,
            headerShadowVisible: false,
            headerStyle: { backgroundColor: COLORS.background },
            headerLargeTitleStyle: { fontFamily: FONTS.display, color: COLORS.text },
          }}
        />
        <Stack.Screen
          name="swipe"
          options={{
            title: t('screens.sort'),
            headerShadowVisible: false,
            headerStyle: { backgroundColor: COLORS.background },
          }}
        />
        <Stack.Screen
          name="filters"
          options={{
            title: t('screens.filter'),
            presentation: 'modal',
            headerShadowVisible: false,
            headerStyle: { backgroundColor: COLORS.background },
          }}
        />
        <Stack.Screen
          name="review"
          options={{
            title: t('screens.review'),
            headerShadowVisible: false,
            headerStyle: { backgroundColor: COLORS.background },
          }}
        />
      </Stack>
    </>
  );
}
