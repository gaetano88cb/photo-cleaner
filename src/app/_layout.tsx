import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { LibraryProvider } from '@/state/LibraryContext';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <LibraryProvider>
        <Stack>
          <Stack.Screen name="index" options={{ title: 'Photo Cleaner' }} />
          <Stack.Screen name="filters" options={{ title: 'Filter', presentation: 'modal' }} />
          <Stack.Screen name="review" options={{ title: 'Review' }} />
        </Stack>
      </LibraryProvider>
      <StatusBar style="auto" />
    </GestureHandlerRootView>
  );
}
