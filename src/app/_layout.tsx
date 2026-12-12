import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  return (
    <>
      <Stack>
        <Stack.Screen name="index" options={{ title: 'Photo Cleaner' }} />
      </Stack>
      <StatusBar style="auto" />
    </>
  );
}
