import * as Haptics from 'expo-haptics';
import { Link, Stack } from 'expo-router';
import { presentPermissionsPicker } from 'expo-media-library';
import { useCallback, useMemo, useRef } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActionBar } from '@/components/ActionBar';
import { HeaderButton } from '@/components/HeaderButton';
import { PermissionPrompt } from '@/components/PermissionPrompt';
import {
  NextCard,
  SwipeCard,
  type ActionProgress,
  type SwipeCardHandle,
} from '@/components/SwipeCard';
import { ACTION_COLORS } from '@/lib/actionColors';
import { applyFilter, describeFilter } from '@/lib/filters';
import { countMarks, idsMarkedForDeletion, queueIds, type SwipeAction } from '@/lib/marks';
import { useLibraryContext } from '@/state/LibraryContext';

export default function SwipeScreen() {
  const {
    permission,
    requestPermission,
    limited,
    library,
    reload,
    items,
    filter,
    loaded,
    state,
    canUndo,
    decide,
    skip,
    undo,
  } = useLibraryContext();
  const cardRef = useRef<SwipeCardHandle>(null);
  const keepProgress = useSharedValue(0);
  const deleteProgress = useSharedValue(0);
  const skipProgress = useSharedValue(0);
  const progress: ActionProgress = useMemo(
    () => ({ keep: keepProgress, delete: deleteProgress, skip: skipProgress }),
    [keepProgress, deleteProgress, skipProgress],
  );

  const visible = useMemo(() => applyFilter(items, filter), [items, filter]);
  const byId = useMemo(() => new Map(items.map((item) => [item.id, item])), [items]);
  const ids = useMemo(() => visible.map((item) => item.id), [visible]);
  const queue = useMemo(() => queueIds(ids, state), [ids, state]);
  const counts = useMemo(() => countMarks(ids, state), [ids, state]);
  const toDelete = useMemo(
    () =>
      idsMarkedForDeletion(
        items.map((item) => item.id),
        state,
      ).length,
    [items, state],
  );
  const current = queue[0] === undefined ? undefined : byId.get(queue[0]);
  const next = queue[1] === undefined ? undefined : byId.get(queue[1]);

  const resetProgress = useCallback(() => {
    keepProgress.set(0);
    deleteProgress.set(0);
    skipProgress.set(0);
  }, [keepProgress, deleteProgress, skipProgress]);

  const handleAction = useCallback(
    (id: string, action: SwipeAction) => {
      resetProgress();
      if (action === 'skip') {
        void Haptics.selectionAsync();
        skip(id);
        return;
      }
      void Haptics.impactAsync(
        action === 'delete'
          ? Haptics.ImpactFeedbackStyle.Medium
          : Haptics.ImpactFeedbackStyle.Light,
      );
      decide(id, action);
    },
    [decide, skip, resetProgress],
  );

  const handleUndo = useCallback(() => {
    void Haptics.selectionAsync();
    resetProgress();
    undo();
  }, [undo, resetProgress]);

  if (!permission)
    return (
      <Centered>
        <ActivityIndicator />
      </Centered>
    );
  if (!permission.granted) {
    return (
      <PermissionPrompt
        canAskAgain={permission.canAskAgain}
        onRequest={() => void requestPermission()}
      />
    );
  }
  if (library.status === 'loading' || !loaded) {
    return (
      <Centered>
        <ActivityIndicator />
        <Text style={styles.muted}>Reading your library…</Text>
      </Centered>
    );
  }
  if (library.status === 'error') {
    return (
      <Centered>
        <Text style={styles.muted}>{library.message}</Text>
        <Pressable onPress={reload}>
          <Text style={styles.link}>Try again</Text>
        </Pressable>
      </Centered>
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <Stack.Screen
        options={{
          headerLeft: () => <HeaderButton href="/filters" label="Filter" />,
          headerRight: () => (
            <HeaderButton
              href="/review"
              label={toDelete > 0 ? `Review (${toDelete.toLocaleString()})` : 'Review'}
            />
          ),
        }}
      />
      <View style={styles.header}>
        <Link href="/filters" asChild>
          <Pressable hitSlop={6}>
            <Text style={styles.filter}>{describeFilter(filter)} ▾</Text>
          </Pressable>
        </Link>
        <Text style={styles.progress}>
          {counts.sorted.toLocaleString()} of {ids.length.toLocaleString()} sorted
        </Text>
        <Text style={styles.counts}>
          <Text style={styles.keep}>{counts.keep.toLocaleString()} keep</Text>
          {'  ·  '}
          <Text style={styles.delete}>{counts.delete.toLocaleString()} delete</Text>
          {counts.skipped > 0 && (
            <>
              {'  ·  '}
              <Text style={styles.skip}>{counts.skipped.toLocaleString()} skipped</Text>
            </>
          )}
        </Text>
        {limited && (
          <Pressable onPress={() => void presentPermissionsPicker(['photo', 'video'])}>
            <Text style={styles.link}>You gave access to some items only. Choose more</Text>
          </Pressable>
        )}
      </View>

      <View style={styles.deck}>
        {current ? (
          <>
            {next && <NextCard key={next.id} item={next} />}
            <SwipeCard
              key={current.id}
              ref={cardRef}
              item={current}
              progress={progress}
              onAction={handleAction}
            />
          </>
        ) : (
          <Centered>
            <Text style={styles.doneTitle}>
              {ids.length === 0 ? 'Nothing here' : 'All sorted 🎉'}
            </Text>
            <Text style={styles.muted}>
              {ids.length === 0
                ? 'No photos or videos match this filter.'
                : `${toDelete.toLocaleString()} items are marked for deletion.`}
            </Text>
            {toDelete > 0 && (
              <Link href="/review" asChild>
                <Pressable style={styles.primaryButton}>
                  <Text style={styles.primaryButtonText}>Review and delete</Text>
                </Pressable>
              </Link>
            )}
          </Centered>
        )}
      </View>

      <ActionBar
        progress={progress}
        canUndo={canUndo}
        disabled={!current}
        onAction={(action) => cardRef.current?.swipe(action)}
        onUndo={handleUndo}
      />
    </SafeAreaView>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return <View style={styles.centered}>{children}</View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
  header: { alignItems: 'center', paddingVertical: 12, gap: 4 },
  filter: { fontSize: 15, color: '#007aff', fontWeight: '600' },
  progress: { fontSize: 17, fontWeight: '600' },
  primaryButton: {
    marginTop: 8,
    backgroundColor: '#ff3b30',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  primaryButtonText: { color: '#fff', fontSize: 17, fontWeight: '600' },
  counts: { fontSize: 15, color: '#666' },
  keep: { color: ACTION_COLORS.keep, fontWeight: '600' },
  delete: { color: ACTION_COLORS.delete, fontWeight: '600' },
  skip: { color: ACTION_COLORS.skip, fontWeight: '600' },
  deck: { flex: 1, marginHorizontal: 16 },
  doneTitle: { fontSize: 24, fontWeight: '700' },
  muted: { fontSize: 15, color: '#666', textAlign: 'center' },
  link: { fontSize: 15, color: '#007aff', textAlign: 'center' },
});
