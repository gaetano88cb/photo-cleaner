import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState, type ComponentProps } from 'react';
import {
  ActivityIndicator,
  Pressable,
  SectionList,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  deleteAndVerify,
  formatDuration,
  groupByMonth,
  idsInGroup,
  isDeleteCancelled,
  monthKey,
  parseMarkedGroup,
  parseMediaKind,
  parseMonthParam,
  type Decision,
  type LibraryItem,
  type MarkedGroup,
  type MediaKind,
} from '@/core';
import { LIBRARY_IMAGE_CACHE, photoLibrary, thumbnailSource } from '@/platform';
import { useLibraryContext } from '@/state/LibraryContext';
import { kindLabel, monthLabel, useI18n, type Translator } from '@/i18n';
import { ACTION_COLORS } from '@/theme/actionColors';
import { COLORS, withAlpha } from '@/theme/colors';
import { FONTS } from '@/theme/fonts';

const MIN_COLUMNS = 4;
const GAP = 4;
const PADDING = 12;
/** On a Mac window the grid stays a comfortable width, centred. */
const MAX_WIDTH = 900;

type IconName = ComponentProps<typeof Ionicons>['name'];

type Copy = { title: string; hint: string; emptyTitle: string; empty: string };

function groupCopy({ t }: Translator, group: MarkedGroup): Copy {
  return {
    title: t(`review.${group}.title`),
    hint: t(`review.${group}.hint`),
    emptyTitle: t(`review.${group}.emptyTitle`),
    empty: t(`review.${group}.empty`),
  };
}

function kindCopy(i18n: Translator, kind: MediaKind): Copy {
  const { t } = i18n;
  return {
    title: kindLabel(i18n, kind),
    hint: t('review.kindHint'),
    emptyTitle: t(`review.kindEmptyTitle.${kind}`),
    empty: t(`review.kindEmpty.${kind}`),
  };
}

function monthCopy(i18n: Translator, month: string): Copy {
  const { t } = i18n;
  return {
    title: monthLabel(i18n, month),
    hint: t('review.kindHint'),
    emptyTitle: t('review.monthEmptyTitle'),
    empty: t('review.monthEmpty'),
  };
}

/** What went wrong in the last delete, kept as data so it shows in the current language. */
type DeleteError =
  { type: 'partial'; remaining: number; total: number } | { type: 'system'; message: string };

/**
 * A grid of items in one group: marked for deletion (the default, with the delete button),
 * kept, or skipped. With `?kind=photo|video|screenshot` it lists every item of that type
 * instead, and with `?month=2026-03` every item from that month, each with its current choice.
 * Tapping a tile flips it between keep and delete.
 */
export default function ReviewScreen() {
  const params = useLocalSearchParams<{ show?: string; kind?: string; month?: string }>();
  const kind = parseMediaKind(params.kind);
  const month = kind ? null : parseMonthParam(params.month);
  // A type or month view behaves like the kept and skipped grids: no delete button, no dimming.
  const group = kind || month ? 'keep' : parseMarkedGroup(params.show);
  const i18n = useI18n();
  const { t, formatNumber } = i18n;
  const copy = kind
    ? kindCopy(i18n, kind)
    : month
      ? monthCopy(i18n, month)
      : groupCopy(i18n, group);
  const { items, library, state, decide, afterDelete } = useLibraryContext();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const gridWidth = Math.min(width, MAX_WIDTH) - PADDING * 2;
  // Four columns on a phone; wider windows (Mac, iPad) get more, around 120pt each.
  const columns = Math.max(MIN_COLUMNS, Math.floor(gridWidth / 120));
  const size = (gridWidth - GAP * (columns - 1)) / columns;

  // Items in the group when the screen opened. Changed ones stay visible, so a tap can be
  // taken back.
  const [shownIds] = useState(() =>
    kind || month
      ? items
          .filter((item) => (kind ? item.kind === kind : monthKey(item.creationTime) === month))
          .map((item) => item.id)
      : idsInGroup(
          items.map((item) => item.id),
          state,
          group,
        ),
  );
  const byId = useMemo(() => new Map(items.map((item) => [item.id, item])), [items]);
  const shown = useMemo(
    () => shownIds.map((id) => byId.get(id)).filter((item): item is LibraryItem => !!item),
    [shownIds, byId],
  );
  const toDelete = shown.filter((item) => state.marks[item.id] === 'delete').map((i) => i.id);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<DeleteError | null>(null);

  const toggle = (id: string) => {
    decide(id, state.marks[id] === 'delete' ? 'keep' : 'delete');
  };

  const confirmDelete = async () => {
    setError(null);
    setDeleting(true);
    try {
      const { deleted, remaining } = await deleteAndVerify(photoLibrary, toDelete);
      if (deleted.length > 0) afterDelete(deleted);
      if (remaining.length === 0) {
        router.back();
      } else {
        setError({ type: 'partial', remaining: remaining.length, total: toDelete.length });
      }
    } catch (e) {
      // iOS rejects when the user taps "Don't Allow" in its confirmation. That needs no message.
      if (!isDeleteCancelled(e)) {
        setError({ type: 'system', message: e instanceof Error ? e.message : String(e) });
      }
    } finally {
      setDeleting(false);
    }
  };

  const months = useMemo(() => groupByMonth(shown), [shown]);
  const sections = useMemo(
    () =>
      months.map((m) => ({
        month: m.month,
        ids: m.items.map((item) => item.id),
        data: chunk(m.items, columns),
      })),
    [months, columns],
  );

  /** In the deletion review: keeps a whole month, or marks it for deletion again. */
  const toggleMonth = (ids: readonly string[]) => {
    const anyDelete = ids.some((id) => state.marks[id] === 'delete');
    for (const id of ids) {
      const target = anyDelete ? 'keep' : 'delete';
      if (state.marks[id] !== target) decide(id, target);
    }
  };

  const header = <Stack.Screen options={{ title: copy.title }} />;

  if (library.status === 'loading') {
    return (
      <View style={styles.empty}>
        {header}
        <ActivityIndicator />
      </View>
    );
  }

  if (shown.length === 0) {
    return (
      <View style={styles.empty}>
        {header}
        <Ionicons name="images-outline" size={40} color={COLORS.accent} />
        <Text style={styles.emptyTitle}>{copy.emptyTitle}</Text>
        <Text style={styles.muted}>{copy.empty}</Text>
      </View>
    );
  }

  const isDeleteReview = group === 'delete';
  const showMonths = months.length > 1 || month === null;

  return (
    <View style={styles.screen}>
      {header}
      <SectionList
        sections={sections}
        keyExtractor={(row) => row[0].id}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <View style={styles.summary}>
            <Text style={styles.title} accessibilityRole="header">
              {isDeleteReview
                ? t('review.toDeleteTitle', { count: toDelete.length })
                : t('review.itemCount', { count: shown.length })}
            </Text>
            <Text style={styles.muted}>
              {showMonths && months.length > 1
                ? `${t('review.inMonths', { count: months.length })} ${copy.hint}`
                : copy.hint}
            </Text>
          </View>
        }
        renderSectionHeader={({ section }) =>
          showMonths ? (
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>
                {monthLabel(i18n, section.month)}
                <Text style={styles.sectionCount}>{`  ${formatNumber(section.ids.length)}`}</Text>
              </Text>
              {isDeleteReview && (
                <MonthToggle
                  label={monthLabel(i18n, section.month)}
                  anyDelete={section.ids.some((id) => state.marks[id] === 'delete')}
                  onPress={() => toggleMonth(section.ids)}
                />
              )}
            </View>
          ) : null
        }
        renderItem={({ item: row }) => (
          <View style={styles.row}>
            {row.map((item) => (
              <Tile
                key={item.id}
                item={item}
                size={size}
                mark={state.marks[item.id]}
                dimmed={isDeleteReview && state.marks[item.id] !== 'delete'}
                onPress={() => toggle(item.id)}
              />
            ))}
          </View>
        )}
      />
      {isDeleteReview ? (
        <View style={[styles.dockArea, { bottom: 12 + insets.bottom / 2 }]}>
          <View style={styles.dock}>
            {error && (
              <Text style={styles.error}>
                {error.type === 'partial'
                  ? t('review.notAllDeleted', { count: error.remaining, total: error.total })
                  : error.message}
              </Text>
            )}
            <Pressable
              style={({ pressed }) => [
                styles.deleteButton,
                (toDelete.length === 0 || deleting) && styles.disabled,
                pressed && styles.pressed,
              ]}
              disabled={toDelete.length === 0 || deleting}
              onPress={() => void confirmDelete()}
              accessibilityRole="button"
            >
              {deleting ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Ionicons name="trash" size={17} color="#fff" />
                  <Text style={styles.deleteText}>
                    {t('review.deleteButton', { count: toDelete.length })}
                  </Text>
                </>
              )}
            </Pressable>
            <Text style={styles.note}>{t('review.recentlyDeleted')}</Text>
          </View>
        </View>
      ) : (
        <MarkedSummary ids={shownIds} marks={state.marks} bottomInset={insets.bottom} />
      )}
    </View>
  );
}

function chunk<T>(list: readonly T[], size: number): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < list.length; i += size) rows.push(list.slice(i, i + size));
  return rows;
}

type MonthToggleProps = { label: string; anyDelete: boolean; onPress: () => void };

function MonthToggle({ label, anyDelete, onPress }: MonthToggleProps) {
  const { t } = useI18n();
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [styles.monthToggle, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={
        anyDelete
          ? t('review.keepMonthLabel', { month: label })
          : t('review.deleteMonthLabel', { month: label })
      }
    >
      <Text style={[styles.monthToggleText, !anyDelete && { color: COLORS.delete }]}>
        {anyDelete ? t('review.keepMonth') : t('review.deleteMonth')}
      </Text>
    </Pressable>
  );
}

/** For the kept and skipped grids: how many of the shown items are now marked for deletion. */
function MarkedSummary({
  ids,
  marks,
  bottomInset,
}: {
  ids: readonly string[];
  marks: Record<string, Decision>;
  bottomInset: number;
}) {
  const { t } = useI18n();
  const count = ids.filter((id) => marks[id] === 'delete').length;
  if (count === 0) return null;
  return (
    <View style={[styles.dockArea, { bottom: 12 + bottomInset / 2 }]}>
      <View style={styles.dock}>
        <Pressable
          style={({ pressed }) => [styles.deleteButton, pressed && styles.pressed]}
          onPress={() => router.push('/review')}
          accessibilityRole="button"
        >
          <Ionicons name="trash" size={17} color="#fff" />
          <Text style={styles.deleteText}>{t('review.markedSummary', { count })}</Text>
        </Pressable>
      </View>
    </View>
  );
}

type TileProps = {
  item: LibraryItem;
  size: number;
  mark: Decision | undefined;
  /** In the deletion review, items the user chose to keep are faded. */
  dimmed: boolean;
  onPress: () => void;
};

const BADGES: Record<'keep' | 'delete' | 'skip', { color: string; icon: IconName }> = {
  delete: { color: ACTION_COLORS.delete, icon: 'close' },
  keep: { color: ACTION_COLORS.keep, icon: 'checkmark' },
  skip: { color: ACTION_COLORS.skip, icon: 'arrow-up' },
};

function Tile({ item, size, mark, dimmed, onPress }: TileProps) {
  const { t } = useI18n();
  const state = mark ?? 'skip';
  const badge = BADGES[state];
  return (
    <Pressable
      onPress={onPress}
      style={[styles.tile, { width: size, height: size }]}
      accessibilityRole="button"
      accessibilityLabel={t(`review.badge.${state}`)}
    >
      <Image
        source={thumbnailSource(item.id)}
        cachePolicy={LIBRARY_IMAGE_CACHE}
        style={[StyleSheet.absoluteFill, dimmed && styles.kept]}
        contentFit="cover"
        recyclingKey={item.id}
      />
      {item.kind === 'video' && (
        <View style={styles.duration}>
          <Text style={styles.durationText}>▶ {formatDuration(item.duration)}</Text>
        </View>
      )}
      <View style={[styles.badge, { backgroundColor: badge.color }]}>
        <Ionicons name={badge.icon} size={12} color="#fff" />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  content: {
    paddingHorizontal: PADDING,
    paddingBottom: 160,
    width: '100%',
    maxWidth: MAX_WIDTH,
    alignSelf: 'center',
  },
  summary: { paddingTop: 8, paddingHorizontal: 4, gap: 4 },
  title: { fontFamily: FONTS.display, fontSize: 28, color: COLORS.text },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    paddingTop: 20,
    paddingBottom: 8,
  },
  sectionTitle: { fontFamily: FONTS.display, fontSize: 20, color: COLORS.text, flexShrink: 1 },
  sectionCount: { fontFamily: FONTS.bodySemiBold, fontSize: 14, color: COLORS.textMuted },
  monthToggle: {
    backgroundColor: COLORS.surface,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  monthToggleText: { fontFamily: FONTS.bodyBold, fontSize: 13, color: COLORS.accent },
  row: { flexDirection: 'row', gap: GAP, marginBottom: GAP },
  tile: { borderRadius: 10, overflow: 'hidden', backgroundColor: COLORS.track },
  kept: { opacity: 0.35 },
  duration: {
    position: 'absolute',
    left: 5,
    bottom: 5,
    backgroundColor: 'rgba(20, 18, 43, 0.6)',
    borderRadius: 999,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  durationText: { color: '#fff', fontFamily: FONTS.bodyBold, fontSize: 10 },
  badge: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  dockArea: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 12,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  dock: {
    width: '100%',
    maxWidth: MAX_WIDTH - 24,
    backgroundColor: withAlpha(COLORS.night, 0.96),
    borderRadius: 24,
    padding: 12,
    gap: 8,
    boxShadow: `0px 14px 30px ${withAlpha(COLORS.night, 0.35)}`,
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.delete,
    borderRadius: 16,
    paddingVertical: 14,
  },
  pressed: { opacity: 0.8, transform: [{ scale: 0.98 }] },
  disabled: { opacity: 0.4 },
  deleteText: { color: '#fff', fontFamily: FONTS.bodyBold, fontSize: 16 },
  note: {
    color: COLORS.onNight,
    opacity: 0.7,
    fontFamily: FONTS.body,
    fontSize: 12,
    textAlign: 'center',
  },
  error: { color: '#ff8a80', fontFamily: FONTS.bodySemiBold, fontSize: 13, textAlign: 'center' },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 8,
    backgroundColor: COLORS.background,
  },
  emptyTitle: { fontFamily: FONTS.display, fontSize: 24, color: COLORS.text, textAlign: 'center' },
  muted: { fontFamily: FONTS.body, color: COLORS.textMuted, fontSize: 14 },
});
