import Ionicons from '@expo/vector-icons/Ionicons';
import { presentPermissionsPicker } from 'expo-media-library';
import { LinearGradient } from 'expo-linear-gradient';
import { router, type Href } from 'expo-router';
import { useMemo, type ComponentProps } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { LibraryGate } from '@/components/LibraryGate';
import { ProgressRing } from '@/components/ProgressRing';
import { ALL_FILTER, summarizeLibrary, type MediaKind } from '@/core';
import { kindLabel, useI18n } from '@/i18n';
import { useLibraryContext } from '@/state/LibraryContext';
import { COLORS, withAlpha } from '@/theme/colors';
import { FONTS } from '@/theme/fonts';

type IconName = ComponentProps<typeof Ionicons>['name'];

const KINDS: { kind: MediaKind; icon: IconName; color: string }[] = [
  { kind: 'photo', icon: 'images', color: '#7c5cff' },
  { kind: 'video', icon: 'videocam', color: '#ff8a00' },
  { kind: 'screenshot', icon: 'phone-portrait', color: '#14a9c4' },
];

export default function DashboardRoute() {
  return (
    <LibraryGate>
      <Dashboard />
    </LibraryGate>
  );
}

function Dashboard() {
  const { items, state, limited, setFilter } = useLibraryContext();
  const i18n = useI18n();
  const { t, formatNumber: n } = i18n;
  const stats = useMemo(() => summarizeLibrary(items, state), [items, state]);
  const left = stats.unseen + stats.skipped;
  const percent = Math.floor(stats.progress * 100);
  const done = stats.total > 0 && left === 0;

  const sortKind = (kind: MediaKind | 'all') => {
    setFilter({ ...ALL_FILTER, kind });
    router.push('/swipe');
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
    >
      <LinearGradient
        colors={[COLORS.heroFrom, COLORS.heroTo]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        <View style={styles.heroTop}>
          <ProgressRing
            size={128}
            strokeWidth={14}
            total={stats.total}
            trackColor={COLORS.heroTrack}
            segments={[
              { key: 'keep', count: stats.keep, color: COLORS.keep },
              { key: 'delete', count: stats.delete, color: COLORS.delete },
              { key: 'skip', count: stats.skipped, color: COLORS.skip },
            ]}
          >
            <Text
              style={styles.percent}
              accessibilityRole="header"
              accessibilityLabel={t('dashboard.percentSorted', { percent })}
            >
              {`${n(percent)}%`}
            </Text>
            <Text style={styles.percentCaption}>{t('dashboard.ringCaption')}</Text>
          </ProgressRing>

          <View style={styles.heroText}>
            <Text style={styles.eyebrow}>{t('dashboard.eyebrow')}</Text>
            <Text style={styles.heroCount}>
              {n(stats.sorted)}
              <Text style={styles.heroCountTotal}> / {n(stats.total)}</Text>
            </Text>
            <Text style={styles.heroMuted}>{t('dashboard.sortedCaption')}</Text>
            <View style={styles.legend}>
              <LegendDot color={COLORS.keep} label={t('dashboard.legend.keep')} />
              <LegendDot color={COLORS.delete} label={t('dashboard.legend.delete')} />
              <LegendDot color={COLORS.skip} label={t('dashboard.legend.skip')} />
            </View>
          </View>
        </View>

        <Pressable
          style={({ pressed }) => [styles.primary, pressed && styles.pressed]}
          onPress={() => sortKind('all')}
          accessibilityRole="button"
        >
          <Ionicons
            name={done ? 'sparkles' : 'play'}
            size={18}
            color={COLORS.heroFrom}
            style={styles.primaryIcon}
          />
          <Text style={styles.primaryText}>
            {done
              ? t('dashboard.allSorted')
              : stats.sorted === 0
                ? t('dashboard.start')
                : t('dashboard.continue')}
          </Text>
          {left > 0 && (
            <View style={styles.pill}>
              <Text style={styles.pillText}>{t('dashboard.left', { count: left })}</Text>
            </View>
          )}
        </Pressable>
      </LinearGradient>

      <View style={styles.tiles}>
        <StatTile
          label={t('dashboard.tiles.keep')}
          value={stats.keep}
          color={COLORS.keep}
          icon="checkmark-circle"
          href="/review?show=keep"
        />
        <StatTile
          label={t('dashboard.tiles.delete')}
          value={stats.delete}
          color={COLORS.delete}
          icon="trash"
          href="/review"
        />
        <StatTile
          label={t('dashboard.tiles.skip')}
          value={stats.skipped}
          color={COLORS.skip}
          icon="play-skip-forward"
          href="/review?show=skip"
        />
        <StatTile
          label={t('dashboard.tiles.unseen')}
          value={stats.unseen}
          color={COLORS.unseen}
          icon="eye-off"
          href="/swipe"
        />
      </View>

      {stats.delete > 0 && (
        <Pressable
          style={({ pressed }) => [styles.delete, pressed && styles.pressed]}
          onPress={() => router.push('/review')}
          accessibilityRole="button"
        >
          <Ionicons name="trash" size={18} color="#fff" />
          <Text style={styles.deleteText}>
            {t('dashboard.reviewAndDelete', { count: stats.delete })}
          </Text>
        </Pressable>
      )}

      <Text style={styles.section} accessibilityRole="header">
        {t('dashboard.byType')}
      </Text>
      <View style={styles.list}>
        {KINDS.filter(({ kind }) => stats.byKind[kind].total > 0).map(({ kind, icon, color }) => {
          const { total, left: kindLeft } = stats.byKind[kind];
          return (
            <Pressable
              key={kind}
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
              onPress={() =>
                // Once every item of a type is sorted, show them with their choices instead.
                kindLeft === 0 ? router.push(`/review?kind=${kind}`) : sortKind(kind)
              }
              accessibilityRole="button"
              accessibilityHint={
                kindLeft === 0 ? t('dashboard.kindHintSorted') : t('dashboard.kindHintSort')
              }
            >
              <View style={[styles.rowIcon, { backgroundColor: withAlpha(color, 0.14) }]}>
                <Ionicons name={icon} size={20} color={color} />
              </View>
              <View style={styles.rowBody}>
                <View style={styles.rowHeader}>
                  <Text style={styles.rowLabel}>{kindLabel(i18n, kind)}</Text>
                  <Text style={styles.rowDetail}>
                    {kindLeft === 0
                      ? t('dashboard.kindAllSorted', { count: total })
                      : t('dashboard.kindLeft', { left: kindLeft, total })}
                  </Text>
                </View>
                <View style={styles.rowTrack}>
                  <View
                    style={[
                      styles.rowFill,
                      { backgroundColor: color, width: `${((total - kindLeft) / total) * 100}%` },
                    ]}
                  />
                </View>
              </View>
              <Ionicons name="chevron-forward" size={18} color={COLORS.unseen} />
            </Pressable>
          );
        })}
      </View>

      {limited && (
        <Pressable onPress={() => void presentPermissionsPicker(['photo', 'video'])}>
          <Text style={styles.link}>{t('library.limited')}</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Text style={styles.legendText}>{label}</Text>
    </View>
  );
}

type StatTileProps = { label: string; value: number; color: string; icon: IconName; href: Href };

function StatTile({ label, value, color, icon, href }: StatTileProps) {
  const { t, formatNumber } = useI18n();
  return (
    <Pressable
      style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
      onPress={() => router.push(href)}
      accessibilityRole="button"
      accessibilityLabel={t('dashboard.tileLabel', { label, value })}
    >
      <View style={[styles.tileIcon, { backgroundColor: withAlpha(color, 0.15) }]}>
        <Ionicons name={icon} size={20} color={color} />
      </View>
      <Text style={styles.tileValue}>{formatNumber(value)}</Text>
      <Text style={styles.tileLabel}>{label}</Text>
      <View style={[styles.tileAccent, { backgroundColor: color }]} />
    </Pressable>
  );
}

const CARD_SHADOW = '0px 6px 20px rgba(28, 23, 69, 0.07)';

const styles = StyleSheet.create({
  screen: { backgroundColor: COLORS.background },
  content: { padding: 16, gap: 14, paddingBottom: 48 },

  hero: {
    borderRadius: 28,
    padding: 20,
    gap: 20,
    boxShadow: '0px 12px 28px rgba(75, 59, 196, 0.35)',
  },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  percent: { fontFamily: FONTS.display, fontSize: 34, color: COLORS.heroText, lineHeight: 38 },
  percentCaption: { fontFamily: FONTS.bodySemiBold, fontSize: 13, color: COLORS.heroMuted },
  heroText: { flex: 1, gap: 2 },
  eyebrow: {
    fontFamily: FONTS.bodyBold,
    fontSize: 11,
    letterSpacing: 1.4,
    color: COLORS.heroMuted,
    marginBottom: 4,
  },
  heroCount: { fontFamily: FONTS.display, fontSize: 30, color: COLORS.heroText },
  heroCountTotal: { fontFamily: FONTS.displayBold, fontSize: 20, color: COLORS.heroMuted },
  heroMuted: { fontFamily: FONTS.body, fontSize: 14, color: COLORS.heroMuted },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 10 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontFamily: FONTS.bodySemiBold, fontSize: 12, color: COLORS.heroText },

  primary: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 18,
  },
  primaryIcon: { marginRight: 10 },
  primaryText: { flex: 1, fontFamily: FONTS.bodyBold, fontSize: 17, color: COLORS.heroFrom },
  pill: {
    backgroundColor: withAlpha(COLORS.heroTo, 0.12),
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  pillText: { fontFamily: FONTS.bodyBold, fontSize: 13, color: COLORS.heroTo },
  pressed: { opacity: 0.75, transform: [{ scale: 0.98 }] },

  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: {
    flexBasis: '47%',
    flexGrow: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    padding: 16,
    paddingTop: 20,
    overflow: 'hidden',
    boxShadow: CARD_SHADOW,
  },
  tileIcon: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileValue: { fontFamily: FONTS.display, fontSize: 30, color: COLORS.text },
  tileLabel: { fontFamily: FONTS.bodySemiBold, fontSize: 14, color: COLORS.textMuted },
  tileAccent: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 4, opacity: 0.85 },

  delete: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.delete,
    borderRadius: 18,
    paddingVertical: 15,
    boxShadow: `0px 8px 20px ${withAlpha(COLORS.delete, 0.3)}`,
  },
  deleteText: { fontFamily: FONTS.bodyBold, fontSize: 16, color: '#fff' },

  section: { fontFamily: FONTS.displayBold, fontSize: 22, color: COLORS.text, marginTop: 10 },
  list: {
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    paddingVertical: 4,
    boxShadow: CARD_SHADOW,
  },
  row: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12 },
  rowIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBody: { flex: 1, gap: 8 },
  rowHeader: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  rowLabel: { fontFamily: FONTS.bodyBold, fontSize: 16, color: COLORS.text },
  rowDetail: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textMuted },
  rowTrack: { height: 6, borderRadius: 3, backgroundColor: COLORS.track, overflow: 'hidden' },
  rowFill: { height: 6, borderRadius: 3 },
  link: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 15,
    color: COLORS.heroTo,
    textAlign: 'center',
    marginTop: 8,
  },
});
