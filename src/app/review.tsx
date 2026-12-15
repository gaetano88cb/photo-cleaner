import { Image } from 'expo-image';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  deleteAndVerify,
  formatDuration,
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

const COLUMNS = 3;
const GAP = 2;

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
  const { t } = i18n;
  const copy = kind
    ? kindCopy(i18n, kind)
    : month
      ? monthCopy(i18n, month)
      : groupCopy(i18n, group);
  const { items, library, state, decide, afterDelete } = useLibraryContext();
  const { width } = useWindowDimensions();
  const size = (width - GAP * (COLUMNS - 1)) / COLUMNS;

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
        <Text style={styles.emptyTitle}>{copy.emptyTitle}</Text>
        <Text style={styles.muted}>{copy.empty}</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      {header}
      <Text style={styles.hint}>{copy.hint}</Text>
      <FlatList
        data={shown}
        keyExtractor={(item) => item.id}
        numColumns={COLUMNS}
        columnWrapperStyle={{ gap: GAP }}
        contentContainerStyle={{ gap: GAP }}
        renderItem={({ item }) => (
          <Tile
            item={item}
            size={size}
            mark={state.marks[item.id]}
            dimmed={group === 'delete' && state.marks[item.id] !== 'delete'}
            onPress={() => toggle(item.id)}
          />
        )}
      />
      {group === 'delete' ? (
        <View style={styles.footer}>
          {error && (
            <Text style={styles.error}>
              {error.type === 'partial'
                ? t('review.notAllDeleted', { count: error.remaining, total: error.total })
                : error.message}
            </Text>
          )}
          <Pressable
            style={[styles.deleteButton, (toDelete.length === 0 || deleting) && styles.disabled]}
            disabled={toDelete.length === 0 || deleting}
            onPress={() => void confirmDelete()}
            accessibilityRole="button"
          >
            {deleting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.deleteText}>
                {t('review.deleteButton', { count: toDelete.length })}
              </Text>
            )}
          </Pressable>
          <Text style={styles.muted}>{t('review.recentlyDeleted')}</Text>
        </View>
      ) : (
        <MarkedSummary ids={shownIds} marks={state.marks} />
      )}
    </SafeAreaView>
  );
}

/** For the kept and skipped grids: how many of the shown items are now marked for deletion. */
function MarkedSummary({
  ids,
  marks,
}: {
  ids: readonly string[];
  marks: Record<string, Decision>;
}) {
  const { t } = useI18n();
  const count = ids.filter((id) => marks[id] === 'delete').length;
  if (count === 0) return null;
  return (
    <View style={styles.footer}>
      <Pressable
        style={styles.outlineButton}
        onPress={() => router.push('/review')}
        accessibilityRole="button"
      >
        <Text style={styles.outlineText}>{t('review.markedSummary', { count })}</Text>
      </Pressable>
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

const BADGES: Record<'keep' | 'delete' | 'skip', { color: string; text: string }> = {
  delete: { color: ACTION_COLORS.delete, text: '✕' },
  keep: { color: ACTION_COLORS.keep, text: '✓' },
  skip: { color: ACTION_COLORS.skip, text: '↷' },
};

function Tile({ item, size, mark, dimmed, onPress }: TileProps) {
  const { t } = useI18n();
  const state = mark ?? 'skip';
  const badge = BADGES[state];
  return (
    <Pressable
      onPress={onPress}
      style={{ width: size, height: size }}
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
        <Text style={styles.duration}>▶ {formatDuration(item.duration)}</Text>
      )}
      <View style={[styles.badge, { backgroundColor: badge.color }]}>
        <Text style={styles.badgeText}>{badge.text}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  hint: { textAlign: 'center', color: '#8e8e93', fontSize: 14, paddingVertical: 10 },
  kept: { opacity: 0.4 },
  duration: {
    position: 'absolute',
    left: 6,
    bottom: 6,
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowRadius: 3,
  },
  badge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: '800' },
  footer: { padding: 16, gap: 8 },
  deleteButton: {
    backgroundColor: ACTION_COLORS.delete,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  disabled: { opacity: 0.4 },
  deleteText: { color: '#fff', fontSize: 17, fontWeight: '600' },
  outlineButton: {
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: ACTION_COLORS.delete,
  },
  outlineText: { color: ACTION_COLORS.delete, fontSize: 17, fontWeight: '600' },
  error: { color: ACTION_COLORS.delete, textAlign: 'center' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 8 },
  emptyTitle: { fontSize: 22, fontWeight: '700' },
  muted: { color: '#8e8e93', fontSize: 14, textAlign: 'center' },
});
