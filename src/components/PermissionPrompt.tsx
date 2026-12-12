import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

type Props = {
  canAskAgain: boolean;
  onRequest: () => void;
};

export function PermissionPrompt({ canAskAgain, onRequest }: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Allow access to your photos</Text>
      <Text style={styles.body}>
        Photo Cleaner shows your photos one at a time so you can sort them. Nothing leaves your
        phone, and nothing is deleted until you review and confirm.
      </Text>
      {canAskAgain ? (
        <Pressable style={styles.button} onPress={onRequest} accessibilityRole="button">
          <Text style={styles.buttonText}>Allow access</Text>
        </Pressable>
      ) : (
        <Pressable
          style={styles.button}
          onPress={() => void Linking.openSettings()}
          accessibilityRole="button"
        >
          <Text style={styles.buttonText}>Open Settings</Text>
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
