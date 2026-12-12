import { Image } from 'expo-image';
import { router } from 'expo-router';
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
import { formatDuration } from '@/lib/filters';
import { deleteAssets, thumbnailSource, type LibraryItem } from '@/lib/library';
import { idsMarkedForDeletion } from '@/lib/marks';
import { useLibraryContext } from '@/state/LibraryContext';

const COLUMNS = 3;
const GAP = 2;

export default function ReviewScreen() {
  const { items, library, state, decide, afterDelete } = useLibraryContext();
  const { width } = useWindowDimensions();
  const size = (width - GAP * (COLUMNS - 1)) / COLUMNS;

  // Items marked for deletion when the screen opened. Restored ones stay visible, so a tap
  // can be taken back.
  const [shownIds] = useState(() =>
    idsMarkedForDeletion(
      items.map((item) => item.id),
      state,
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

  if (library.status === 'loading') {
    return (
      <View style={styles.empty}>
        <ActivityIndicator />
      </View>
    );
  }

  if (shown.length === 0) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyTitle}>Nothing to delete</Text>
        <Text style={styles.muted}>
          Swipe left on photos you don&apos;t want, then come back here.
        </Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <Text style={styles.hint}>Tap an item to keep it. Tap again to mark it for deletion.</Text>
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
            marked={state.marks[item.id] === 'delete'}
            onPress={() => toggle(item.id)}
          />
        )}
      />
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
    </SafeAreaView>
  );
}

type TileProps = { item: LibraryItem; size: number; marked: boolean; onPress: () => void };

function Tile({ item, size, marked, onPress }: TileProps) {
  return (
    <Pressable
      onPress={onPress}
      style={{ width: size, height: size }}
      accessibilityRole="button"
      accessibilityLabel={marked ? 'Marked for deletion. Tap to keep' : 'Kept. Tap to delete'}
    >
      <Image
        source={thumbnailSource(item.id)}
        style={[StyleSheet.absoluteFill, !marked && styles.kept]}
        contentFit="cover"
        recyclingKey={item.id}
      />
      {item.kind === 'video' && (
        <Text style={styles.duration}>▶ {formatDuration(item.duration)}</Text>
      )}
      <View
        style={[
          styles.badge,
          { backgroundColor: marked ? ACTION_COLORS.delete : ACTION_COLORS.keep },
        ]}
      >
        <Text style={styles.badgeText}>{marked ? '✕' : '✓'}</Text>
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
  error: { color: ACTION_COLORS.delete, textAlign: 'center' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 8 },
  emptyTitle: { fontSize: 22, fontWeight: '700' },
  muted: { color: '#8e8e93', fontSize: 14, textAlign: 'center' },
});
