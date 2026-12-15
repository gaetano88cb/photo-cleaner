import Ionicons from '@expo/vector-icons/Ionicons';
import { useImperativeHandle, type ComponentProps, type Ref } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import type { LibraryItem, SwipeAction } from '@/core';
import { useI18n } from '@/i18n';
import { ACTION_COLORS } from '@/theme/actionColors';
import { COLORS, withAlpha } from '@/theme/colors';
import { FONTS } from '@/theme/fonts';

import { MediaView } from './MediaView';

export type SwipeCardHandle = {
  /** Shows the chosen action on the card, animates it away, then reports it. */
  swipe: (action: SwipeAction) => void;
};

/**
 * How strongly each action is shown right now, from 0 to 1. The card writes it while it is
 * dragged or animated, and other views (the buttons) read it to light up in sync.
 */
export type ActionProgress = Record<SwipeAction, SharedValue<number>>;

type Props = {
  item: LibraryItem;
  progress: ActionProgress;
  onAction: (id: string, action: SwipeAction) => void;
  ref?: Ref<SwipeCardHandle>;
};

const SWIPE_VELOCITY = 800;
const PREVIEW_MS = 160;
const HOLD_MS = 120;
const FLY_OUT_MS = 200;
const MAX_BORDER = 8;
const MAX_VEIL_OPACITY = 0.35;

export function SwipeCard({ item, progress, onAction, ref }: Props) {
  const { id } = item;
  const { formatDate } = useI18n();
  const { width, height } = useWindowDimensions();
  const thresholdX = width * 0.3;
  const thresholdY = height * 0.15;
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);

  /** Converts the card position into how strongly each action is shown. */
  const amounts = (x: number, y: number) => {
    'worklet';
    const up = Math.abs(y) > Math.abs(x) && y < 0;
    return {
      keep: up ? 0 : interpolate(x, [0, thresholdX], [0, 1], Extrapolation.CLAMP),
      delete: up ? 0 : interpolate(x, [-thresholdX, 0], [1, 0], Extrapolation.CLAMP),
      skip: up ? interpolate(y, [-thresholdY, 0], [1, 0], Extrapolation.CLAMP) : 0,
    };
  };

  const syncProgress = (x: number, y: number) => {
    'worklet';
    const a = amounts(x, y);
    progress.keep.set(a.keep);
    progress.delete.set(a.delete);
    progress.skip.set(a.skip);
  };

  const target = (action: SwipeAction) => {
    'worklet';
    if (action === 'keep') return { x: width * 1.5, y: 0, previewX: thresholdX, previewY: 0 };
    if (action === 'delete') return { x: -width * 1.5, y: 0, previewX: -thresholdX, previewY: 0 };
    return { x: 0, y: -height, previewX: 0, previewY: -thresholdY };
  };

  const finish = (action: SwipeAction) => {
    'worklet';
    scheduleOnRN(onAction, id, action);
  };

  /** Used after a drag: the action is already visible, so the card just leaves. */
  const flyOut = (action: SwipeAction) => {
    'worklet';
    const t = target(action);
    progress[action].set(1);
    translateY.set(withTiming(t.y, { duration: FLY_OUT_MS }));
    translateX.set(
      withTiming(t.x, { duration: FLY_OUT_MS }, (done) => {
        if (done) finish(action);
      }),
    );
  };

  /** Used after a button tap: first show the colored border, then leave. */
  const previewThenFlyOut = (action: SwipeAction) => {
    'worklet';
    const t = target(action);
    progress[action].set(
      withSequence(withTiming(1, { duration: PREVIEW_MS }), withTiming(1, { duration: HOLD_MS })),
    );
    translateY.set(
      withSequence(
        withTiming(t.previewY, { duration: PREVIEW_MS }),
        withTiming(t.previewY, { duration: HOLD_MS }),
        withTiming(t.y, { duration: FLY_OUT_MS }),
      ),
    );
    translateX.set(
      withSequence(
        withTiming(t.previewX, { duration: PREVIEW_MS }),
        withTiming(t.previewX, { duration: HOLD_MS }),
        withTiming(t.x, { duration: FLY_OUT_MS }, (done) => {
          if (done) finish(action);
        }),
      ),
    );
  };

  useImperativeHandle(ref, () => ({
    swipe: (action) => scheduleOnUI(previewThenFlyOut, action),
  }));

  const pan = usePanGesture({
    minDistance: 10,
    onUpdate: (event) => {
      translateX.set(event.translationX);
      translateY.set(event.translationY);
      syncProgress(event.translationX, event.translationY);
    },
    onDeactivate: (event) => {
      const { translationX: x, translationY: y, velocityX, velocityY } = event;
      const vertical = Math.abs(y) > Math.abs(x);
      if (vertical && (y < -thresholdY || velocityY < -SWIPE_VELOCITY)) {
        flyOut('skip');
      } else if (!vertical && (x > thresholdX || velocityX > SWIPE_VELOCITY)) {
        flyOut('keep');
      } else if (!vertical && (x < -thresholdX || velocityX < -SWIPE_VELOCITY)) {
        flyOut('delete');
      } else {
        translateX.set(withSpring(0));
        translateY.set(withSpring(0));
        progress.keep.set(withTiming(0));
        progress.delete.set(withTiming(0));
        progress.skip.set(withTiming(0));
      }
    },
  });

  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.get() },
      { translateY: translateY.get() },
      {
        rotate: `${interpolate(translateX.get(), [-width, width], [-12, 12], Extrapolation.CLAMP)}deg`,
      },
    ],
  }));
  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[styles.card, cardStyle]}>
        <View style={styles.photo}>
          <MediaView item={item} playVideo backdrop />
          <Veil action="keep" progress={progress.keep} />
          <Veil action="delete" progress={progress.delete} />
          <Veil action="skip" progress={progress.skip} />
          <Border action="keep" progress={progress.keep} />
          <Border action="delete" progress={progress.delete} />
          <Border action="skip" progress={progress.skip} />
          {item.creationTime !== null && (
            <View style={styles.date}>
              <Text style={styles.dateText}>{formatDate(item.creationTime)}</Text>
            </View>
          )}
          <ActionBadge action="keep" progress={progress.keep} />
          <ActionBadge action="delete" progress={progress.delete} />
          <ActionBadge action="skip" progress={progress.skip} />
        </View>
      </Animated.View>
    </GestureDetector>
  );
}

type OverlayProps = { action: SwipeAction; progress: SharedValue<number> };

/** A light, tinted layer over the photo so the stamp stands out while deciding. */
function Veil({ action, progress }: OverlayProps) {
  const style = useAnimatedStyle(() => ({ opacity: progress.get() * MAX_VEIL_OPACITY }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.veil, { backgroundColor: ACTION_COLORS[action] }, style]}
    />
  );
}

/** A colored frame around the photo that grows as the action gets closer. */
function Border({ action, progress }: OverlayProps) {
  const style = useAnimatedStyle(() => ({
    opacity: progress.get(),
    borderWidth: interpolate(progress.get(), [0, 1], [2, MAX_BORDER]),
  }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.border, { borderColor: ACTION_COLORS[action] }, style]}
    />
  );
}

const BADGE_ICONS: Record<SwipeAction, ComponentProps<typeof Ionicons>['name']> = {
  keep: 'checkmark',
  delete: 'close',
  skip: 'arrow-up',
};

/** A round badge with the action's icon that pops in as the action gets closer. */
function ActionBadge({ action, progress }: OverlayProps) {
  const style = useAnimatedStyle(() => ({
    opacity: progress.get(),
    transform: [{ scale: interpolate(progress.get(), [0, 1], [0.5, 1]) }],
  }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.badge,
        BADGE_POSITIONS[action],
        {
          backgroundColor: ACTION_COLORS[action],
          boxShadow: `0px 8px 18px ${withAlpha(ACTION_COLORS[action], 0.45)}`,
        },
        style,
      ]}
    >
      <Ionicons name={BADGE_ICONS[action]} size={36} color="#fff" />
    </Animated.View>
  );
}

/**
 * A card waiting in the deck behind the active one. `depth` 1 is right behind it, 2 behind that;
 * each step sits a little higher and smaller, so the deck reads as a stack.
 */
export function NextCard({ item, depth }: { item: LibraryItem; depth: 1 | 2 }) {
  return (
    <View
      style={[
        styles.card,
        {
          transformOrigin: 'top',
          transform: [{ translateY: -11 * depth }, { scale: 1 - 0.05 * depth }],
          opacity: depth === 1 ? 1 : 0.7,
        },
      ]}
    >
      <View style={styles.photo}>
        <MediaView item={item} />
      </View>
    </View>
  );
}

const FRAME = 6;
const RADIUS = 28;

const styles = StyleSheet.create({
  card: {
    ...StyleSheet.absoluteFill,
    borderRadius: RADIUS,
    padding: FRAME,
    backgroundColor: COLORS.surface,
    boxShadow: '0px 18px 36px rgba(28, 23, 69, 0.18)',
  },
  photo: {
    flex: 1,
    borderRadius: RADIUS - FRAME,
    overflow: 'hidden',
    backgroundColor: COLORS.night,
  },
  veil: {
    ...StyleSheet.absoluteFill,
  },
  border: {
    ...StyleSheet.absoluteFill,
    borderRadius: RADIUS - FRAME,
  },
  date: {
    position: 'absolute',
    left: 12,
    bottom: 12,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(20, 18, 43, 0.6)',
  },
  dateText: { color: '#fff', fontFamily: FONTS.bodyBold, fontSize: 13 },
  badge: {
    position: 'absolute',
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

const BADGE_POSITIONS = {
  keep: { top: 18, left: 18 },
  delete: { top: 18, right: 18 },
  skip: { bottom: 56, alignSelf: 'center' },
} as const;
