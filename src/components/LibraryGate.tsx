import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { PermissionPrompt } from '@/components/PermissionPrompt';
import { useI18n } from '@/i18n';
import { useLibraryContext } from '@/state/LibraryContext';

/**
 * Shows the permission prompt, a loading state or a load error until the library and the
 * saved marks are ready, then renders its children.
 */
export function LibraryGate({ children }: { children: ReactNode }) {
  const { permission, requestPermission, library, reload, loaded } = useLibraryContext();
  const { t } = useI18n();

  if (!permission) {
    return (
      <Centered>
        <ActivityIndicator />
      </Centered>
    );
  }
  if (!permission.granted) {
    return (
      <PermissionPrompt
        canAskAgain={permission.canAskAgain}
        onRequest={() => void requestPermission()}
      />
    );
  }
  if (library.status === 'loading' || !loaded) {
    return (
      <Centered>
        <ActivityIndicator />
        <Text style={styles.muted}>{t('library.loading')}</Text>
      </Centered>
    );
  }
  if (library.status === 'error') {
    return (
      <Centered>
        <Text style={styles.muted}>{library.message ?? t('library.loadFailed')}</Text>
        <Pressable onPress={reload} accessibilityRole="button">
          <Text style={styles.link}>{t('library.tryAgain')}</Text>
        </Pressable>
      </Centered>
    );
  }
  return children;
}

export function Centered({ children }: { children: ReactNode }) {
  return <View style={styles.centered}>{children}</View>;
}

const styles = StyleSheet.create({
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
  muted: { fontSize: 15, color: '#666', textAlign: 'center' },
  link: { fontSize: 15, color: '#007aff', textAlign: 'center' },
});
