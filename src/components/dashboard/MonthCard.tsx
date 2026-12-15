import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Thumbnail } from '@/components/Thumbnail';
import { MONTH_PREVIEW_SIZE, type MonthSummary } from '@/core';
import { useI18n } from '@/i18n';
import { COLORS } from '@/theme/colors';
import { FONTS } from '@/theme/fonts';

type Props = {
  summary: MonthSummary;
  label: string;
  onPress: () => void;
};

const MOSAIC_HEIGHT = 132;
const GAP = 3;

/**
 * One month of the library: a mosaic of its photos (unsorted ones first), how much is left and
 * a progress bar. A finished month gets a green stamp.
 */
export function MonthCard({ summary, label, onPress }: Props) {
  const { t } = useI18n();
  const { total, unsorted, preview } = summary;
  const done = unsorted === 0;
  const detail = done
    ? t('filters.monthAllSorted', { count: total })
    : t('filters.monthLeft', { left: unsorted, total });
  // Empty slots keep the mosaic's shape for months with fewer than five items.
  const slots = Array.from({ length: MONTH_PREVIEW_SIZE }, (_, i) => preview[i] ?? null);
  const [first, ...rest] = slots;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${detail}`}
      accessibilityHint={done ? t('dashboard.monthHintSorted') : t('dashboard.monthHintSort')}
    >
      <View>
        <View style={[styles.mosaic, done && styles.mosaicDone]}>
          <Tile id={first} style={styles.big} />
          <View style={styles.smallGrid}>
            {rest.map((id, i) => (
              <Tile key={id ?? `empty-${i}`} id={id} style={styles.small} />
            ))}
          </View>
        </View>
        {done && (
          <View style={styles.stamp}>
            <Ionicons name="checkmark" size={14} color="#fff" />
            <Text style={styles.stampText}>{t('dashboard.monthDone')}</Text>
          </View>
        )}
      </View>
      <View style={styles.body}>
        <View style={styles.text}>
          <Text style={styles.label}>{label}</Text>
          <Text style={styles.detail}>{detail}</Text>
          <View style={styles.track}>
            <View
              style={[
                styles.fill,
                {
                  width: `${((total - unsorted) / total) * 100}%`,
                  backgroundColor: done ? COLORS.keep : COLORS.accent,
                },
              ]}
            />
          </View>
        </View>
        <View style={[styles.go, done && styles.goDone]}>
          <Ionicons
            name={done ? 'grid' : 'play'}
            size={done ? 16 : 17}
            color={done ? COLORS.accent : '#fff'}
            style={done ? undefined : styles.playIcon}
          />
        </View>
      </View>
    </Pressable>
  );
}

function Tile({ id, style }: { id: string | null; style: object }) {
  if (id === null) return <View style={[style, styles.placeholder]} />;
  return <Thumbnail id={id} style={style} />;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    overflow: 'hidden',
    boxShadow: '0px 6px 20px rgba(28, 23, 69, 0.07)',
  },
  pressed: { opacity: 0.8, transform: [{ scale: 0.985 }] },
  mosaic: { height: MOSAIC_HEIGHT, flexDirection: 'row', gap: GAP },
  mosaicDone: { opacity: 0.6 },
  big: { flex: 2 },
  smallGrid: { flex: 2, flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  small: { width: `${50 - 1}%`, flexGrow: 1, height: (MOSAIC_HEIGHT - GAP) / 2 },
  placeholder: { backgroundColor: COLORS.track },
  stamp: {
    position: 'absolute',
    top: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.keep,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  stampText: { fontFamily: FONTS.bodyBold, fontSize: 12, color: '#fff' },
  body: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, paddingTop: 12 },
  text: { flex: 1, gap: 4 },
  label: { fontFamily: FONTS.display, fontSize: 22, color: COLORS.text },
  detail: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textMuted },
  track: {
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.track,
    overflow: 'hidden',
    marginTop: 4,
  },
  fill: { height: 6, borderRadius: 3 },
  go: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  goDone: { backgroundColor: COLORS.track },
  playIcon: { marginLeft: 3 },
});
