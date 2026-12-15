import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';

import type { SwipeAction } from '@/core';
import { useI18n } from '@/i18n';
import { ACTION_COLORS } from '@/theme/actionColors';

import type { ActionProgress } from './SwipeCard';

type Props = {
  progress: ActionProgress;
  canUndo: boolean;
  disabled: boolean;
  onAction: (action: SwipeAction) => void;
  onUndo: () => void;
};

export function ActionBar({ progress, canUndo, disabled, onAction, onUndo }: Props) {
  const { t } = useI18n();
  return (
    <View style={styles.bar}>
      <ActionButton
        symbol="✕"
        caption={t('actions.delete')}
        color={ACTION_COLORS.delete}
        progress={progress.delete}
        disabled={disabled}
        onPress={() => onAction('delete')}
      />
      <ActionButton
        symbol="↶"
        caption={t('actions.undo')}
        color="#8e8e93"
        disabled={!canUndo}
        onPress={onUndo}
        small
      />
      <ActionButton
        symbol="↑"
        caption={t('actions.skip')}
        color={ACTION_COLORS.skip}
        progress={progress.skip}
        disabled={disabled}
        onPress={() => onAction('skip')}
        small
      />
      <ActionButton
        symbol="✓"
        caption={t('actions.keep')}
        color={ACTION_COLORS.keep}
        progress={progress.keep}
        disabled={disabled}
        onPress={() => onAction('keep')}
      />
    </View>
  );
}

type ActionButtonProps = {
  symbol: string;
  caption: string;
  color: string;
  /** When set, the button fills with its color as this goes from 0 to 1. */
  progress?: SharedValue<number>;
  disabled: boolean;
  onPress: () => void;
  small?: boolean;
};

function ActionButton({
  symbol,
  caption,
  color,
  progress,
  disabled,
  onPress,
  small,
}: ActionButtonProps) {
  const size = small ? 52 : 68;

  const circleStyle = useAnimatedStyle(() => {
    const p = progress?.get() ?? 0;
    return {
      backgroundColor: interpolateColor(p, [0, 1], ['transparent', color]),
      transform: [{ scale: interpolate(p, [0, 1], [1, 1.18]) }],
    };
  });
  const symbolStyle = useAnimatedStyle(() => ({
    color: interpolateColor(progress?.get() ?? 0, [0, 1], [color, '#ffffff']),
  }));

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={caption}
      style={({ pressed }) => [
        styles.item,
        (pressed || disabled) && { opacity: disabled ? 0.3 : 0.7 },
      ]}
    >
      <Animated.View
        style={[
          styles.circle,
          { width: size, height: size, borderRadius: size / 2, borderColor: color },
          circleStyle,
        ]}
      >
        <Animated.Text style={[styles.symbol, { fontSize: small ? 22 : 30 }, symbolStyle]}>
          {symbol}
        </Animated.Text>
      </Animated.View>
      <Text style={[styles.caption, { color }]}>{caption}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 20,
    paddingVertical: 16,
  },
  item: { alignItems: 'center', gap: 6 },
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  symbol: { fontWeight: '700' },
  caption: { fontSize: 12, fontWeight: '600' },
});
