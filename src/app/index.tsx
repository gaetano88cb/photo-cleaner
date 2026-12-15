import Ionicons from '@expo/vector-icons/Ionicons';
import { presentPermissionsPicker } from 'expo-media-library';
import { router } from 'expo-router';
import { useMemo, useState, type ComponentProps } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { MonthCard } from '@/components/dashboard/MonthCard';
import { NextUpDeck } from '@/components/dashboard/NextUpDeck';
import { LibraryGate } from '@/components/LibraryGate';
import { Thumbnail } from '@/components/Thumbnail';
import {
  ALL_FILTER,
  idsMarkedForDeletion,
  queueIds,
  summarizeLibrary,
  summarizeMonths,
  type Filter,
  type MediaKind,
  type MonthSummary,
} from '@/core';
import { kindLabel, monthLabel, useI18n } from '@/i18n';
import { useLibraryContext } from '@/state/LibraryContext';
import { COLORS, withAlpha } from '@/theme/colors';
import { FONTS } from '@/theme/fonts';

type IconName = ComponentProps<typeof Ionicons>['name'];

const KINDS: { kind: MediaKind; icon: IconName }[] = [
  { kind: 'photo', icon: 'images' },
  { kind: 'video', icon: 'videocam' },
  { kind: 'screenshot', icon: 'phone-portrait' },
];

/** Months listed before "Show more". */
const MONTHS_SHOWN = 6;
/** Thumbnails in the "to delete" strip, before the `+N` tile. */
const DELETE_PREVIEW = 5;
/** On a Mac or iPad window the dashboard stays phone-width, centred. */
const MAX_WIDTH = 640;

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
  const { t } = i18n;
  const [allMonths, setAllMonths] = useState(false);

  const ids = useMemo(() => items.map((item) => item.id), [items]);
  const stats = useMemo(() => summarizeLibrary(items, state), [items, state]);
  const nextUp = useMemo(() => queueIds(ids, state).slice(0, 3), [ids, state]);
  const toDelete = useMemo(() => idsMarkedForDeletion(ids, state), [ids, state]);
  const months = useMemo(
    () => summarizeMonths(items, 'all', (id) => state.marks[id] !== undefined),
    [items, state.marks],
  );

  const left = stats.unseen + stats.skipped;
  const done = stats.total > 0 && left === 0;
  const sortLabel = done
    ? t('dashboard.allSorted')
    : stats.sorted === 0
      ? t('dashboard.start')
      : t('dashboard.continue');

  const sort = (filter: Filter) => {
    setFilter(filter);
    router.push('/swipe');
  };
  const sortAll = () => (done ? router.push('/review?show=keep') : sort(ALL_FILTER));

  const openMonth = (m: MonthSummary) =>
    // Once a month is sorted, show its items with their choices instead.
    m.unsorted === 0
      ? router.push(`/review?month=${m.month}`)
      : sort({ ...ALL_FILTER, month: m.month });

  const hiddenMonths = Math.max(months.length - MONTHS_SHOWN, 0);
  const shownMonths = allMonths ? months : months.slice(0, MONTHS_SHOWN);

  const header = (
    <View style={styles.header}>
      <NextUpDeck
        ids={nextUp}
        badge={left > 0 ? t('dashboard.left', { count: left }) : null}
        emptyTitle={t('dashboard.allSorted')}
        emptyBody={t('dashboard.allSortedBody')}
        accessibilityLabel={sortLabel}
        onPress={sortAll}
      />
      {!done && (
        <Pressable
          style={({ pressed }) => [styles.primary, pressed && styles.pressed]}
          onPress={sortAll}
          accessibilityRole="button"
        >
          <Ionicons name="play" size={17} color={COLORS.onNight} />
          <Text style={styles.primaryText}>{sortLabel}</Text>
        </Pressable>
      )}

      <ProgressCard stats={stats} onSortKind={(kind) => sort({ ...ALL_FILTER, kind })} />

      {toDelete.length > 0 && <DeleteCard ids={toDelete} />}

      {months.length > 0 && (
        <Text style={styles.section} accessibilityRole="header">
          {t('dashboard.months')}
        </Text>
      )}
    </View>
  );

  const footer = (
    <View style={styles.footer}>
      {hiddenMonths > 0 && (
        <Pressable
          onPress={() => setAllMonths((v) => !v)}
          style={({ pressed }) => [styles.more, pressed && styles.pressed]}
          accessibilityRole="button"
        >
          <Text style={styles.moreText}>
            {allMonths
              ? t('dashboard.showFewerMonths')
              : t('dashboard.showAllMonths', { count: hiddenMonths })}
          </Text>
        </Pressable>
      )}
      {limited && (
        <Pressable onPress={() => void presentPermissionsPicker(['photo', 'video'])}>
          <Text style={styles.link}>{t('library.limited')}</Text>
        </Pressable>
      )}
    </View>
  );

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
      data={shownMonths}
      keyExtractor={(m) => m.month}
      ListHeaderComponent={header}
      ListFooterComponent={footer}
      ItemSeparatorComponent={MonthGap}
      renderItem={({ item: m }) => (
        <MonthCard summary={m} label={monthLabel(i18n, m.month)} onPress={() => openMonth(m)} />
      )}
    />
  );
}

function MonthGap() {
  return <View style={styles.monthGap} />;
}

type ProgressCardProps = {
  stats: ReturnType<typeof summarizeLibrary>;
  onSortKind: (kind: MediaKind) => void;
};

/** How far along the library is: one bar split by choice, then shortcuts by type. */
function ProgressCard({ stats, onSortKind }: ProgressCardProps) {
  const i18n = useI18n();
  const { t, formatNumber: n } = i18n;
  const percent = Math.floor(stats.progress * 100);
  const segments = [
    { key: 'keep', count: stats.keep, color: COLORS.keep },
    { key: 'delete', count: stats.delete, color: COLORS.delete },
    { key: 'skip', count: stats.skipped, color: COLORS.skip },
    { key: 'unseen', count: stats.unseen, color: COLORS.track },
  ].filter((s) => s.count > 0);
  const kinds = KINDS.filter(({ kind }) => stats.byKind[kind].total > 0);

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text
          style={styles.cardTitle}
          accessibilityRole="header"
          accessibilityLabel={t('dashboard.percentSorted', { percent })}
        >
          {t('dashboard.progressTitle', { percent: n(percent) })}
        </Text>
        <Text style={styles.muted}>
          {t('dashboard.progressDetail', { sorted: stats.sorted, total: stats.total })}
        </Text>
      </View>
      <View style={styles.bar}>
        {segments.map((s) => (
          <View key={s.key} style={{ flex: s.count, backgroundColor: s.color }} />
        ))}
      </View>
      <View style={styles.chips}>
        <Chip
          color={COLORS.keep}
          text={t('dashboard.chips.keep', { count: stats.keep })}
          label={t('dashboard.chipLabel.keep', { count: stats.keep })}
          onPress={() => router.push('/review?show=keep')}
        />
        <Chip
          color={COLORS.skip}
          text={t('dashboard.chips.skip', { count: stats.skipped })}
          label={t('dashboard.chipLabel.skip', { count: stats.skipped })}
          onPress={() => router.push('/review?show=skip')}
        />
      </View>

      {kinds.length > 1 && (
        <>
          <Text style={styles.subhead}>{t('dashboard.sortOnly')}</Text>
          <View style={styles.chips}>
            {kinds.map(({ kind, icon }) => {
              const kindLeft = stats.byKind[kind].left;
              return (
                <Pressable
                  key={kind}
                  style={({ pressed }) => [styles.kind, pressed && styles.pressed]}
                  onPress={() =>
                    // Once every item of a type is sorted, show them with their choices instead.
                    kindLeft === 0 ? router.push(`/review?kind=${kind}`) : onSortKind(kind)
                  }
                  accessibilityRole="button"
                  accessibilityHint={
                    kindLeft === 0 ? t('dashboard.kindHintSorted') : t('dashboard.kindHintSort')
                  }
                >
                  <Ionicons name={icon} size={15} color={COLORS.accent} />
                  <Text style={styles.kindText}>{kindLabel(i18n, kind)}</Text>
                  {kindLeft === 0 ? (
                    <Ionicons name="checkmark-circle" size={15} color={COLORS.keep} />
                  ) : (
                    <Text style={styles.kindCount}>{n(kindLeft)}</Text>
                  )}
                </Pressable>
              );
            })}
          </View>
        </>
      )}
    </View>
  );
}

type ChipProps = { color: string; text: string; label: string; onPress: () => void };

function Chip({ color, text, label, onPress }: ChipProps) {
  return (
    <Pressable
      style={({ pressed }) => [styles.chip, pressed && styles.pressed]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={styles.chipText}>{text}</Text>
    </Pressable>
  );
}

/** The items marked for deletion, as a strip of thumbnails, with the way to review them. */
function DeleteCard({ ids }: { ids: readonly string[] }) {
  const { t } = useI18n();
  const shown = ids.slice(0, ids.length > DELETE_PREVIEW + 1 ? DELETE_PREVIEW : DELETE_PREVIEW + 1);
  const more = ids.length - shown.length;
  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>{t('dashboard.toDelete', { count: ids.length })}</Text>
        <Text style={styles.muted}>{t('dashboard.notDeletedYet')}</Text>
      </View>
      <View style={styles.strip}>
        {shown.map((id) => (
          <View key={id} style={styles.stripTile}>
            <Thumbnail id={id} style={StyleSheet.absoluteFill} />
            <View style={styles.stripTint} />
          </View>
        ))}
        {more > 0 && (
          <View style={[styles.stripTile, styles.stripMore]}>
            <Text style={styles.stripMoreText}>{t('dashboard.more', { count: more })}</Text>
          </View>
        )}
        {/* Keeps tiles square when there are only a few. */}
        {Array.from(
          { length: Math.max(DELETE_PREVIEW + 1 - shown.length - (more > 0 ? 1 : 0), 0) },
          (_, i) => (
            <View key={`spacer-${i}`} style={styles.stripSpacer} />
          ),
        )}
      </View>
      <Pressable
        style={({ pressed }) => [styles.delete, pressed && styles.pressed]}
        onPress={() => router.push('/review')}
        accessibilityRole="button"
      >
        <Ionicons name="trash" size={17} color="#fff" />
        <Text style={styles.deleteText}>{t('dashboard.reviewAndDelete')}</Text>
      </Pressable>
    </View>
  );
}

const CARD_SHADOW = '0px 6px 20px rgba(28, 23, 69, 0.07)';

const styles = StyleSheet.create({
  screen: { backgroundColor: COLORS.background },
  content: {
    padding: 16,
    paddingBottom: 48,
    width: '100%',
    maxWidth: MAX_WIDTH,
    alignSelf: 'center',
  },
  header: { gap: 14, marginBottom: 12 },
  footer: { gap: 14, marginTop: 14 },
  monthGap: { height: 12 },
  pressed: { opacity: 0.75, transform: [{ scale: 0.98 }] },

  primary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: COLORS.night,
    borderRadius: 18,
    paddingVertical: 16,
    boxShadow: `0px 10px 24px ${withAlpha(COLORS.night, 0.28)}`,
  },
  primaryText: { fontFamily: FONTS.bodyBold, fontSize: 17, color: COLORS.onNight },

  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    padding: 16,
    boxShadow: CARD_SHADOW,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  cardTitle: { fontFamily: FONTS.displayBold, fontSize: 21, color: COLORS.text },
  muted: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textMuted },
  bar: {
    flexDirection: 'row',
    gap: 2,
    height: 12,
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: COLORS.track,
    marginTop: 12,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.background,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  chipText: { fontFamily: FONTS.bodySemiBold, fontSize: 13, color: COLORS.text },
  subhead: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 16,
  },
  kind: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  kindText: { fontFamily: FONTS.bodySemiBold, fontSize: 13, color: COLORS.text },
  kindCount: { fontFamily: FONTS.bodyBold, fontSize: 13, color: COLORS.accent },

  strip: { flexDirection: 'row', gap: 6, marginVertical: 12 },
  stripTile: { flex: 1, aspectRatio: 1, borderRadius: 10, overflow: 'hidden' },
  stripTint: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: withAlpha(COLORS.delete, 0.16),
  },
  stripMore: {
    backgroundColor: withAlpha(COLORS.delete, 0.12),
    alignItems: 'center',
    justifyContent: 'center',
  },
  stripMoreText: { fontFamily: FONTS.display, fontSize: 15, color: COLORS.delete },
  stripSpacer: { flex: 1 },
  delete: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.delete,
    borderRadius: 16,
    paddingVertical: 14,
  },
  deleteText: { fontFamily: FONTS.bodyBold, fontSize: 16, color: '#fff' },

  section: { fontFamily: FONTS.displayBold, fontSize: 22, color: COLORS.text, marginTop: 8 },
  more: {
    alignSelf: 'center',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: withAlpha(COLORS.accent, 0.1),
  },
  moreText: { fontFamily: FONTS.bodyBold, fontSize: 14, color: COLORS.accent },
  link: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 15,
    color: COLORS.accent,
    textAlign: 'center',
  },
});
