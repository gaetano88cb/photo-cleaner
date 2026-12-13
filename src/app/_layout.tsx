import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { clearImageDiskCache } from '@/lib/library';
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
      <LibraryProvider>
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
              title: 'Photo Cleaner',
              headerLargeTitle: true,
              headerLargeTitleShadowVisible: false,
              headerShadowVisible: false,
              headerStyle: { backgroundColor: COLORS.background },
              headerLargeTitleStyle: { fontFamily: FONTS.display, color: COLORS.text },
            }}
          />
          <Stack.Screen name="swipe" options={{ title: 'Sort' }} />
          <Stack.Screen name="filters" options={{ title: 'Filter', presentation: 'modal' }} />
          <Stack.Screen name="review" options={{ title: 'Review' }} />
        </Stack>
      </LibraryProvider>
      <StatusBar style="auto" />
    </GestureHandlerRootView>
  );
}
