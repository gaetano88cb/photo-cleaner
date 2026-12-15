import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { PermissionPrompt } from '@/components/PermissionPrompt';
import { useI18n } from '@/i18n';
import { useLibraryContext } from '@/state/LibraryContext';
import { COLORS } from '@/theme/colors';
import { FONTS } from '@/theme/fonts';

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
        <ActivityIndicator color={COLORS.accent} />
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
        <ActivityIndicator color={COLORS.accent} />
        <Text style={styles.muted}>{t('library.loading')}</Text>
      </Centered>
    );
  }
  if (library.status === 'error') {
    return (
      <Centered>
        <Ionicons name="alert-circle-outline" size={40} color={COLORS.delete} />
        <Text style={styles.muted}>{library.message ?? t('library.loadFailed')}</Text>
        <Pressable
          onPress={reload}
          style={({ pressed }) => [styles.button, pressed && styles.pressed]}
          accessibilityRole="button"
        >
          <Ionicons name="refresh" size={17} color={COLORS.onNight} />
          <Text style={styles.buttonText}>{t('library.tryAgain')}</Text>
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
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 24,
    backgroundColor: COLORS.background,
  },
  muted: { fontFamily: FONTS.body, fontSize: 15, color: COLORS.textMuted, textAlign: 'center' },
  button: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.night,
    borderRadius: 16,
    paddingHorizontal: 22,
    paddingVertical: 13,
  },
  pressed: { opacity: 0.8, transform: [{ scale: 0.98 }] },
  buttonText: { fontFamily: FONTS.bodyBold, fontSize: 16, color: COLORS.onNight },
});
