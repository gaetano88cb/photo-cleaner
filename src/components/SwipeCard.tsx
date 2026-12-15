import { useImperativeHandle, type Ref } from 'react';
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
  const { t } = useI18n();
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
        <MediaView item={item} playVideo />
        <Veil action="keep" progress={progress.keep} />
        <Veil action="delete" progress={progress.delete} />
        <Veil action="skip" progress={progress.skip} />
        <Border action="keep" progress={progress.keep} />
        <Border action="delete" progress={progress.delete} />
        <Border action="skip" progress={progress.skip} />
        <Label text={t('stamps.keep')} action="keep" progress={progress.keep} rotate={-15} />
        <Label text={t('stamps.delete')} action="delete" progress={progress.delete} rotate={15} />
        <Label text={t('stamps.skip')} action="skip" progress={progress.skip} rotate={0} />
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

/** A stamp naming the action, like KEEP or DELETE. */
function Label({
  text,
  action,
  progress,
  rotate,
}: OverlayProps & { text: string; rotate: number }) {
  const color = ACTION_COLORS[action];
  const style = useAnimatedStyle(() => ({
    opacity: progress.get(),
    transform: [
      { rotate: `${rotate}deg` },
      { scale: interpolate(progress.get(), [0, 1], [0.8, 1]) },
    ],
  }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.label, LABEL_POSITIONS[action], { borderColor: color }, style]}
    >
      <Text style={[styles.labelText, { color }]}>{text}</Text>
    </Animated.View>
  );
}

/** The next item, shown still behind the active card. */
export function NextCard({ item }: { item: LibraryItem }) {
  return (
    <View style={[styles.card, styles.nextCard]}>
      <MediaView item={item} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    ...StyleSheet.absoluteFill,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#111',
  },
  nextCard: {
    transform: [{ scale: 0.95 }],
    opacity: 0.6,
  },
  veil: {
    ...StyleSheet.absoluteFill,
  },
  border: {
    ...StyleSheet.absoluteFill,
    borderRadius: 20,
  },
  label: {
    position: 'absolute',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderWidth: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.7)',
  },
  labelText: {
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: 2,
  },
});

const LABEL_POSITIONS = {
  keep: { top: 32, left: 24 },
  delete: { top: 32, right: 24 },
  skip: { bottom: 40, alignSelf: 'center' },
} as const;
