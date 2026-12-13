import { Stack } from 'expo-router';
import { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { clearImageDiskCache } from '@/lib/library';
import { LibraryProvider } from '@/state/LibraryContext';

export default function RootLayout() {
  useEffect(() => {
    void clearImageDiskCache();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <LibraryProvider>
        {/*
          On iOS 26 the default header is a see-through Liquid Glass bar that content slides
          under. These screens are not scroll views, so keep the header solid and lay content
          out below it.
        */}
        <Stack screenOptions={{ headerTransparent: false }}>
          <Stack.Screen name="index" options={{ title: 'Photo Cleaner' }} />
          <Stack.Screen name="swipe" options={{ title: 'Sort' }} />
          <Stack.Screen name="filters" options={{ title: 'Filter', presentation: 'modal' }} />
          <Stack.Screen name="review" options={{ title: 'Review' }} />
        </Stack>
      </LibraryProvider>
      <StatusBar style="auto" />
    </GestureHandlerRootView>
  );
}
