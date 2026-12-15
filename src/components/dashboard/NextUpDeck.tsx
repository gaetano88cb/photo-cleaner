import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';

import { Thumbnail } from '@/components/Thumbnail';
import { ACTION_COLORS } from '@/theme/actionColors';
import { COLORS } from '@/theme/colors';
import { FONTS } from '@/theme/fonts';

type Props = {
  /** The next items to sort, top card first. At most three are shown. */
  ids: readonly string[];
  /** Text on the badge above the deck, e.g. `1,581 left`. Hidden when null. */
  badge: string | null;
  /** Shown on a blank card when there is nothing left to sort. */
  emptyTitle: string;
  emptyBody: string;
  accessibilityLabel: string;
  onPress: () => void;
};

const CARD_WIDTH = 196;
const CARD_HEIGHT = 256;

/** Where each card sits once fanned out: back left, back right, front. */
const FAN = [
  { rotate: -9, x: -34 },
  { rotate: 7, x: 34 },
  { rotate: -1, x: 0 },
];

/**
 * The next photos to sort as a fanned stack of cards, like the app icon. The cards fan out
 * once when the dashboard opens; tapping the deck resumes sorting.
 */
export function NextUpDeck({
  ids,
  badge,
  emptyTitle,
  emptyBody,
  accessibilityLabel,
  onPress,
}: Props) {
  const spread = useSharedValue(0);
  useEffect(() => {
    spread.value = withSpring(1, {
      damping: 14,
      stiffness: 120,
      reduceMotion: ReduceMotion.System,
    });
  }, [spread]);

  // Back cards first so the front card is drawn on top.
  const cards = ids.slice(0, 3).reverse();
  const empty = cards.length === 0;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.deck, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
    >
      {empty ? (
        <FannedCard spread={spread} slot={2}>
          <View style={styles.emptyCard}>
            <Ionicons name="sparkles" size={34} color={COLORS.accent} />
            <Text style={styles.emptyTitle}>{emptyTitle}</Text>
            <Text style={styles.emptyBody}>{emptyBody}</Text>
          </View>
        </FannedCard>
      ) : (
        cards.map((id, index) => {
          // With fewer than three cards, the ones shown take the front slots.
          const slot = FAN.length - cards.length + index;
          const front = index === cards.length - 1;
          return (
            <FannedCard key={id} spread={spread} slot={slot}>
              <Thumbnail id={id} style={StyleSheet.absoluteFill} />
              {front && (
                <View style={styles.hints}>
                  <View style={[styles.hint, { backgroundColor: ACTION_COLORS.delete }]}>
                    <Ionicons name="close" size={20} color="#fff" />
                  </View>
                  <View style={[styles.hint, { backgroundColor: ACTION_COLORS.keep }]}>
                    <Ionicons name="checkmark" size={20} color="#fff" />
                  </View>
                </View>
              )}
            </FannedCard>
          );
        })
      )}
      {badge !== null && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badge}</Text>
        </View>
      )}
    </Pressable>
  );
}

type FannedCardProps = { spread: SharedValue<number>; slot: number; children: ReactNode };

function FannedCard({ spread, slot, children }: FannedCardProps) {
  const { rotate, x } = FAN[slot];
  const style = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotate * spread.value}deg` }, { translateX: x * spread.value }],
  }));
  return <Animated.View style={[styles.card, style]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  deck: {
    height: CARD_HEIGHT + 40,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 14,
  },
  pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  card: {
    position: 'absolute',
    bottom: 14,
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    borderRadius: 24,
    borderWidth: 5,
    borderColor: COLORS.surface,
    backgroundColor: COLORS.surface,
    overflow: 'hidden',
    boxShadow: '0px 14px 30px rgba(28, 23, 69, 0.22)',
  },
  hints: {
    position: 'absolute',
    left: 10,
    right: 10,
    bottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  hint: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.92,
  },
  emptyCard: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 18 },
  emptyTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 20,
    color: COLORS.text,
    textAlign: 'center',
  },
  emptyBody: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textMuted, textAlign: 'center' },
  badge: {
    position: 'absolute',
    top: 0,
    backgroundColor: COLORS.night,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  badgeText: { fontFamily: FONTS.bodyBold, fontSize: 13, color: COLORS.onNight },
});
