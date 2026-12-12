import { Pressable, StyleSheet, Text, View } from 'react-native';

type Props = {
  canUndo: boolean;
  disabled: boolean;
  onDelete: () => void;
  onUndo: () => void;
  onKeep: () => void;
};

export function ActionBar({ canUndo, disabled, onDelete, onUndo, onKeep }: Props) {
  return (
    <View style={styles.bar}>
      <RoundButton
        label="✕"
        color="#ff3b30"
        accessibilityLabel="Mark for deletion"
        disabled={disabled}
        onPress={onDelete}
      />
      <RoundButton
        label="↶"
        color="#8e8e93"
        accessibilityLabel="Undo last choice"
        disabled={!canUndo}
        onPress={onUndo}
        small
      />
      <RoundButton
        label="✓"
        color="#34c759"
        accessibilityLabel="Keep"
        disabled={disabled}
        onPress={onKeep}
      />
    </View>
  );
}

type RoundButtonProps = {
  label: string;
  color: string;
  accessibilityLabel: string;
  disabled: boolean;
  onPress: () => void;
  small?: boolean;
};

function RoundButton({
  label,
  color,
  accessibilityLabel,
  disabled,
  onPress,
  small,
}: RoundButtonProps) {
  const size = small ? 52 : 68;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [
        styles.button,
        { width: size, height: size, borderRadius: size / 2, borderColor: color },
        (pressed || disabled) && { opacity: disabled ? 0.3 : 0.6 },
      ]}
    >
      <Text style={[styles.label, { color, fontSize: small ? 24 : 30 }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 28,
    paddingVertical: 16,
  },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  label: { fontWeight: '700' },
});
