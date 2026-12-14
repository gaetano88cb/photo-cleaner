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

import { ACTION_COLORS } from '@/lib/actionColors';
import { formatDuration, kindLabel, parseMediaKind } from '@/lib/filters';
import {
  deleteAssets,
  LIBRARY_IMAGE_CACHE,
  thumbnailSource,
  type LibraryItem,
  type MediaKind,
} from '@/lib/library';
import type { Decision } from '@/lib/marks';
import { idsInGroup, parseMarkedGroup, type MarkedGroup } from '@/lib/stats';
import { useLibraryContext } from '@/state/LibraryContext';

const COLUMNS = 3;
const GAP = 2;

type Copy = { title: string; hint: string; emptyTitle: string; empty: string };

const COPY: Record<MarkedGroup, Copy> = {
  delete: {
    title: 'Review',
    hint: 'Tap an item to keep it. Tap again to mark it for deletion.',
    emptyTitle: 'Nothing to delete',
    empty: "Swipe left on photos you don't want, then come back here.",
  },
  keep: {
    title: 'Kept',
    hint: 'Tap an item to mark it for deletion. Tap again to keep it.',
    emptyTitle: 'Nothing kept yet',
    empty: 'Swipe right on photos you want to keep.',
  },
  skip: {
    title: 'Skipped',
    hint: 'Tap an item to mark it for deletion. Tap again to keep it.',
    emptyTitle: 'Nothing skipped',
    empty: 'Swipe up on a photo to decide about it later.',
  },
};

function kindCopy(kind: MediaKind): Copy {
  const label = kindLabel(kind);
  return {
    title: label,
    hint: 'Tap an item to switch between keep and delete.',
    emptyTitle: `No ${label.toLowerCase()}`,
    empty: `There are no ${label.toLowerCase()} in your library.`,
  };
}

/**
 * A grid of items in one group: marked for deletion (the default, with the delete button),
 * kept, or skipped. With `?kind=photo|video|screenshot` it lists every item of that type
 * instead, each with its current choice. Tapping a tile flips it between keep and delete.
 */
export default function ReviewScreen() {
  const params = useLocalSearchParams<{ show?: string; kind?: string }>();
  const kind = parseMediaKind(params.kind);
  // A type view behaves like the kept and skipped grids: no delete button, no dimming.
  const group = kind ? 'keep' : parseMarkedGroup(params.show);
  const copy = kind ? kindCopy(kind) : COPY[group];
  const { items, library, state, decide, afterDelete } = useLibraryContext();
  const { width } = useWindowDimensions();
  const size = (width - GAP * (COLUMNS - 1)) / COLUMNS;

  // Items in the group when the screen opened. Changed ones stay visible, so a tap can be
  // taken back.
  const [shownIds] = useState(() =>
    kind
      ? items.filter((item) => item.kind === kind).map((item) => item.id)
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
  const [error, setError] = useState<string | null>(null);

  const toggle = (id: string) => {
    decide(id, state.marks[id] === 'delete' ? 'keep' : 'delete');
  };

  const confirmDelete = async () => {
    setError(null);
    setDeleting(true);
    try {
      const { deleted, remaining } = await deleteAssets(toDelete);
      if (deleted.length > 0) afterDelete(deleted);
      if (remaining.length === 0) {
        router.back();
      } else {
        setError(
          `${remaining.length.toLocaleString()} of ${toDelete.length.toLocaleString()} items ` +
            `were not deleted by Photos. They are still marked, so you can try again.`,
        );
      }
    } catch (e) {
      // iOS rejects when the user taps "Don't Allow" in its confirmation. That needs no message.
      const message = e instanceof Error ? e.message : String(e);
      if (!/cancel|denied|3072/i.test(message)) setError(message);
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
          {error && <Text style={styles.error}>{error}</Text>}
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
                Delete {toDelete.length.toLocaleString()} {toDelete.length === 1 ? 'item' : 'items'}
              </Text>
            )}
          </Pressable>
          <Text style={styles.muted}>Deleted items stay in Recently Deleted for 30 days.</Text>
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
  const count = ids.filter((id) => marks[id] === 'delete').length;
  if (count === 0) return null;
  return (
    <View style={styles.footer}>
      <Pressable
        style={styles.outlineButton}
        onPress={() => router.replace('/review')}
        accessibilityRole="button"
      >
        <Text style={styles.outlineText}>
          {count.toLocaleString()} marked for deletion · Review
        </Text>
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

const BADGES: Record<'keep' | 'delete' | 'skip', { color: string; text: string; label: string }> = {
  delete: { color: ACTION_COLORS.delete, text: '✕', label: 'Marked for deletion. Tap to keep' },
  keep: { color: ACTION_COLORS.keep, text: '✓', label: 'Kept. Tap to delete' },
  skip: { color: ACTION_COLORS.skip, text: '↷', label: 'Skipped. Tap to delete' },
};

function Tile({ item, size, mark, dimmed, onPress }: TileProps) {
  const badge = BADGES[mark ?? 'skip'];
  return (
    <Pressable
      onPress={onPress}
      style={{ width: size, height: size }}
      accessibilityRole="button"
      accessibilityLabel={badge.label}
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
