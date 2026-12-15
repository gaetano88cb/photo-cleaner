import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { useI18n } from '@/i18n';

type Props = {
  canAskAgain: boolean;
  onRequest: () => void;
};

export function PermissionPrompt({ canAskAgain, onRequest }: Props) {
  const { t } = useI18n();
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{t('permission.title')}</Text>
      <Text style={styles.body}>{t('permission.body')}</Text>
      {canAskAgain ? (
        <Pressable style={styles.button} onPress={onRequest} accessibilityRole="button">
          <Text style={styles.buttonText}>{t('permission.allow')}</Text>
        </Pressable>
      ) : (
        <Pressable
          style={styles.button}
          onPress={() => void Linking.openSettings()}
          accessibilityRole="button"
        >
          <Text style={styles.buttonText}>{t('permission.openSettings')}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 16 },
  title: { fontSize: 22, fontWeight: '700', textAlign: 'center' },
  body: { fontSize: 16, color: '#666', textAlign: 'center', lineHeight: 22 },
  button: {
    marginTop: 8,
    backgroundColor: '#007aff',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  buttonText: { color: '#fff', fontSize: 17, fontWeight: '600' },
});
