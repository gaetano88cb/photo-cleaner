import { useImperativeHandle, type Ref } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import type { Decision } from '@/lib/marks';

import { PhotoView } from './PhotoView';

export type SwipeCardHandle = {
  /** Animates the card off screen, then reports the decision. */
  swipe: (decision: Decision) => void;
};

type Props = {
  id: string;
  onDecide: (id: string, decision: Decision) => void;
  ref?: Ref<SwipeCardHandle>;
};

const SWIPE_VELOCITY = 800;
const FLY_OUT_MS = 180;

export function SwipeCard({ id, onDecide, ref }: Props) {
  const { width } = useWindowDimensions();
  const threshold = width * 0.3;
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);

  const flyOut = (decision: Decision) => {
    'worklet';
    const toX = (decision === 'keep' ? 1 : -1) * width * 1.5;
    translateX.set(
      withTiming(toX, { duration: FLY_OUT_MS }, (finished) => {
        if (finished) scheduleOnRN(onDecide, id, decision);
      }),
    );
  };

  useImperativeHandle(ref, () => ({ swipe: (decision) => scheduleOnUI(flyOut, decision) }));

  const pan = usePanGesture({
    activeOffsetX: [-10, 10],
    onUpdate: (event) => {
      translateX.set(event.translationX);
      translateY.set(event.translationY * 0.2);
    },
    onDeactivate: (event) => {
      const { translationX, velocityX } = event;
      if (translationX > threshold || velocityX > SWIPE_VELOCITY) {
        flyOut('keep');
      } else if (translationX < -threshold || velocityX < -SWIPE_VELOCITY) {
        flyOut('delete');
      } else {
        translateX.set(withSpring(0));
      }
      translateY.set(withSpring(0));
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
  const keepStyle = useAnimatedStyle(() => ({
    opacity: interpolate(translateX.get(), [0, threshold], [0, 1], Extrapolation.CLAMP),
  }));
  const deleteStyle = useAnimatedStyle(() => ({
    opacity: interpolate(translateX.get(), [-threshold, 0], [1, 0], Extrapolation.CLAMP),
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[styles.card, cardStyle]}>
        <PhotoView id={id} />
        <Animated.View style={[styles.label, styles.keepLabel, keepStyle]}>
          <Text style={[styles.labelText, styles.keepText]}>KEEP</Text>
        </Animated.View>
        <Animated.View style={[styles.label, styles.deleteLabel, deleteStyle]}>
          <Text style={[styles.labelText, styles.deleteText]}>DELETE</Text>
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
}

/** The next photo, shown still behind the active card. */
export function NextCard({ id }: { id: string }) {
  return (
    <View style={[styles.card, styles.nextCard]}>
      <PhotoView id={id} />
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
  label: {
    position: 'absolute',
    top: 32,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderWidth: 4,
    borderRadius: 8,
  },
  keepLabel: {
    left: 24,
    borderColor: '#34c759',
    transform: [{ rotate: '-15deg' }],
  },
  deleteLabel: {
    right: 24,
    borderColor: '#ff3b30',
    transform: [{ rotate: '15deg' }],
  },
  labelText: {
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: 2,
  },
  keepText: { color: '#34c759' },
  deleteText: { color: '#ff3b30' },
});
