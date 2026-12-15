import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Polygon, Rect, Stop } from 'react-native-svg';

import { useI18n } from '@/i18n';
import { ACTION_COLORS } from '@/theme/actionColors';
import { COLORS, withAlpha } from '@/theme/colors';
import { FONTS } from '@/theme/fonts';

type Props = {
  canAskAgain: boolean;
  onRequest: () => void;
};

type IconName = ComponentProps<typeof Ionicons>['name'];

const POINTS: { key: 'swipe' | 'private' | 'confirm'; icon: IconName; color: string }[] = [
  { key: 'swipe', icon: 'swap-horizontal', color: ACTION_COLORS.keep },
  { key: 'private', icon: 'lock-closed', color: COLORS.accent },
  { key: 'confirm', icon: 'trash', color: ACTION_COLORS.delete },
];

/**
 * The first screen: what the app does and the two promises that matter (nothing leaves the phone,
 * nothing is deleted without a review), then the request for photo access.
 */
export function PermissionPrompt({ canAskAgain, onRequest }: Props) {
  const { t } = useI18n();
  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Deck />
        <Text style={styles.title} accessibilityRole="header">
          {t('permission.title')}
        </Text>
        <View style={styles.points}>
          {POINTS.map(({ key, icon, color }) => (
            <View key={key} style={styles.point}>
              <View style={[styles.pointIcon, { backgroundColor: withAlpha(color, 0.12) }]}>
                <Ionicons name={icon} size={18} color={color} />
              </View>
              <View style={styles.pointText}>
                <Text style={styles.pointTitle}>{t(`permission.points.${key}.title`)}</Text>
                <Text style={styles.pointBody}>{t(`permission.points.${key}.body`)}</Text>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
      <View style={styles.footer}>
        {!canAskAgain && <Text style={styles.denied}>{t('permission.denied')}</Text>}
        <Pressable
          style={({ pressed }) => [styles.button, pressed && styles.pressed]}
          onPress={canAskAgain ? onRequest : () => void Linking.openSettings()}
          accessibilityRole="button"
        >
          <Text style={styles.buttonText}>
            {canAskAgain ? t('permission.allow') : t('permission.openSettings')}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

/** Drawn stand-ins for photos (there is no access to real ones yet): sky, sun and hills. */
const SCENES = [
  { sky: ['#ffd27a', '#ffefc2'], hills: ['#c07b3c', '#6b3f22'], sun: [28, 30] },
  { sky: ['#9fd8ff', '#e8f6ff'], hills: ['#4f7d5a', '#2d4a35'], sun: [70, 26] },
  { sky: ['#c9b8ff', '#ffe1f0'], hills: ['#5b4a9e', '#2b2357'], sun: [40, 34] },
] as const;

/** Where each card sits: back left, back right, front. */
const FAN = [
  { rotate: '-10deg', x: -50 },
  { rotate: '9deg', x: 50 },
  { rotate: '-1deg', x: 0 },
];

function Deck() {
  return (
    <View
      style={styles.deck}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {SCENES.map((scene, i) => (
        <View
          key={i}
          style={[
            styles.card,
            { transform: [{ rotate: FAN[i].rotate }, { translateX: FAN[i].x }] },
          ]}
        >
          <Scene index={i} />
        </View>
      ))}
      <View style={[styles.badge, styles.keepBadge]}>
        <Ionicons name="checkmark" size={26} color="#fff" />
      </View>
      <View style={[styles.badge, styles.deleteBadge]}>
        <Ionicons name="close" size={26} color="#fff" />
      </View>
    </View>
  );
}

function Scene({ index }: { index: number }) {
  const { sky, hills, sun } = SCENES[index];
  const id = `sky${index}`;
  return (
    <Svg width="100%" height="100%" viewBox="0 0 100 130" preserveAspectRatio="xMidYMid slice">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={sky[0]} />
          <Stop offset="1" stopColor={sky[1]} />
        </LinearGradient>
      </Defs>
      <Rect width="100" height="130" fill={`url(#${id})`} />
      <Circle cx={sun[0]} cy={sun[1]} r="11" fill="#fff" opacity={0.85} />
      <Polygon points="0,88 22,60 44,78 66,52 100,80 100,130 0,130" fill={hills[0]} />
      <Polygon points="0,104 36,90 70,106 100,94 100,130 0,130" fill={hills[1]} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  content: {
    paddingHorizontal: 28,
    paddingTop: 24,
    paddingBottom: 24,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    gap: 22,
  },
  deck: { height: 260, alignItems: 'center', justifyContent: 'center' },
  card: {
    position: 'absolute',
    width: 164,
    height: 216,
    borderRadius: 22,
    borderWidth: 5,
    borderColor: COLORS.surface,
    overflow: 'hidden',
    backgroundColor: COLORS.surface,
    boxShadow: '0px 14px 30px rgba(28, 23, 69, 0.2)',
  },
  badge: {
    position: 'absolute',
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keepBadge: {
    top: 6,
    right: '22%',
    backgroundColor: ACTION_COLORS.keep,
    boxShadow: `0px 8px 18px ${withAlpha(ACTION_COLORS.keep, 0.45)}`,
  },
  deleteBadge: {
    bottom: 10,
    left: '20%',
    backgroundColor: ACTION_COLORS.delete,
    boxShadow: `0px 8px 18px ${withAlpha(ACTION_COLORS.delete, 0.45)}`,
  },
  title: { fontFamily: FONTS.display, fontSize: 32, lineHeight: 36, color: COLORS.text },
  points: { gap: 16 },
  point: { flexDirection: 'row', gap: 14, alignItems: 'flex-start' },
  pointIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pointText: { flex: 1, gap: 2 },
  pointTitle: { fontFamily: FONTS.bodyBold, fontSize: 15, color: COLORS.text },
  pointBody: { fontFamily: FONTS.body, fontSize: 14, lineHeight: 20, color: COLORS.textMuted },
  footer: {
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 40,
    gap: 12,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
  denied: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 14,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
  button: {
    backgroundColor: COLORS.night,
    borderRadius: 18,
    paddingVertical: 17,
    alignItems: 'center',
    boxShadow: `0px 10px 24px ${withAlpha(COLORS.night, 0.28)}`,
  },
  pressed: { opacity: 0.8, transform: [{ scale: 0.98 }] },
  buttonText: { fontFamily: FONTS.bodyBold, fontSize: 17, color: COLORS.onNight },
});
