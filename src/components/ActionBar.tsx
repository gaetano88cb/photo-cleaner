import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';

import type { SwipeAction } from '@/core';
import { useI18n } from '@/i18n';
import { ACTION_COLORS } from '@/theme/actionColors';
import { COLORS, withAlpha } from '@/theme/colors';

import type { ActionProgress } from './SwipeCard';

type IconName = ComponentProps<typeof Ionicons>['name'];

type Props = {
  progress: ActionProgress;
  canUndo: boolean;
  disabled: boolean;
  onAction: (action: SwipeAction) => void;
  onUndo: () => void;
};

/** Undo, delete, skip and keep. Delete and keep are the big ones; each grows as its swipe nears. */
export function ActionBar({ progress, canUndo, disabled, onAction, onUndo }: Props) {
  const { t } = useI18n();
  return (
    <View style={styles.bar}>
      <ActionButton
        icon="arrow-undo"
        label={t('actions.undo')}
        color={COLORS.textMuted}
        disabled={!canUndo}
        onPress={onUndo}
      />
      <ActionButton
        icon="close"
        label={t('actions.delete')}
        color={ACTION_COLORS.delete}
        progress={progress.delete}
        disabled={disabled}
        onPress={() => onAction('delete')}
        big
      />
      <ActionButton
        icon="arrow-up"
        label={t('actions.skip')}
        color={ACTION_COLORS.skip}
        progress={progress.skip}
        disabled={disabled}
        onPress={() => onAction('skip')}
      />
      <ActionButton
        icon="checkmark"
        label={t('actions.keep')}
        color={ACTION_COLORS.keep}
        progress={progress.keep}
        disabled={disabled}
        onPress={() => onAction('keep')}
        big
      />
    </View>
  );
}

type ActionButtonProps = {
  icon: IconName;
  label: string;
  color: string;
  /** When set, the button grows (and a small one fills with its color) as this goes 0 to 1. */
  progress?: SharedValue<number>;
  disabled: boolean;
  onPress: () => void;
  /** Big buttons are filled with their color; small ones are white with a colored icon. */
  big?: boolean;
};

function ActionButton({ icon, label, color, progress, disabled, onPress, big }: ActionButtonProps) {
  const size = big ? 72 : 52;

  const circleStyle = useAnimatedStyle(() => {
    const p = progress?.get() ?? 0;
    return {
      backgroundColor: big ? color : interpolateColor(p, [0, 1], [COLORS.surface, color]),
      transform: [{ scale: interpolate(p, [0, 1], [1, 1.15]) }],
    };
  });
  // The small icon turns white once its circle fills.
  const whiteIconStyle = useAnimatedStyle(() => ({ opacity: progress?.get() ?? 0 }));

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      style={({ pressed }) => [
        (pressed || disabled) && { opacity: disabled ? 0.35 : 0.75 },
        pressed && { transform: [{ scale: 0.94 }] },
      ]}
    >
      <Animated.View
        style={[
          styles.circle,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            boxShadow: big
              ? `0px 10px 22px ${withAlpha(color, 0.35)}`
              : '0px 6px 16px rgba(28, 23, 69, 0.12)',
          },
          circleStyle,
        ]}
      >
        <Ionicons name={icon} size={big ? 34 : 22} color={big ? '#fff' : color} />
        {!big && progress && (
          <Animated.View style={[StyleSheet.absoluteFill, styles.center, whiteIconStyle]}>
            <Ionicons name={icon} size={22} color="#fff" />
          </Animated.View>
        )}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
    paddingTop: 10,
    paddingBottom: 14,
  },
  circle: { alignItems: 'center', justifyContent: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
});
