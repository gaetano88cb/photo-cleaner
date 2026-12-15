import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { Link, Stack } from 'expo-router';
import { presentPermissionsPicker } from 'expo-media-library';
import { useCallback, useMemo, useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActionBar } from '@/components/ActionBar';
import { Filmstrip } from '@/components/Filmstrip';
import { HeaderButton } from '@/components/HeaderButton';
import { Centered, LibraryGate } from '@/components/LibraryGate';
import { KeyboardShortcuts, type ShortcutAction } from '../../modules/keyboard-shortcuts';
import {
  NextCard,
  SwipeCard,
  type ActionProgress,
  type SwipeCardHandle,
} from '@/components/SwipeCard';
import {
  applyFilter,
  countMarks,
  idsMarkedForDeletion,
  queueIds,
  recentChoices,
  type SwipeAction,
} from '@/core';
import { describeFilter, useI18n } from '@/i18n';
import { ACTION_COLORS } from '@/theme/actionColors';
import { COLORS } from '@/theme/colors';
import { FONTS } from '@/theme/fonts';
import { useLibraryContext } from '@/state/LibraryContext';

export default function SwipeRoute() {
  return (
    <LibraryGate>
      <SwipeScreen />
    </LibraryGate>
  );
}

function SwipeScreen() {
  const { limited, items, filter, state, canUndo, decide, skip, undo } = useLibraryContext();
  const i18n = useI18n();
  const { t } = i18n;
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
  const afterNext = queue[2] === undefined ? undefined : byId.get(queue[2]);
  const recent = useMemo(() => recentChoices(ids, state, STRIP_BEHIND), [ids, state]);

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

  const handleShortcut = useCallback(
    (action: ShortcutAction) => {
      if (action === 'undo') {
        if (canUndo) handleUndo();
        return;
      }
      if (current) cardRef.current?.swipe(action);
    },
    [canUndo, current, handleUndo],
  );

  const shortcutTitles = useMemo(
    () => ({
      keep: t('actions.keep'),
      delete: t('actions.delete'),
      skip: t('actions.skip'),
      undo: t('actions.undo'),
    }),
    [t],
  );

  return (
    <KeyboardShortcuts style={styles.screen} titles={shortcutTitles} onShortcut={handleShortcut}>
      <SafeAreaView style={styles.screen} edges={['bottom']}>
        <Stack.Screen
          options={{
            headerRight: () => (
              <HeaderButton
                href="/review"
                label={
                  toDelete > 0 ? t('swipe.reviewCount', { count: toDelete }) : t('swipe.review')
                }
              />
            ),
          }}
        />
        <View style={styles.header}>
          <View style={styles.headerRow}>
            <Link href="/filters" asChild>
              <Pressable hitSlop={6} style={styles.filter} accessibilityRole="button">
                <Ionicons name="calendar-outline" size={15} color={COLORS.accent} />
                <Text style={styles.filterText} numberOfLines={1}>
                  {describeFilter(i18n, filter)}
                </Text>
                <Ionicons name="chevron-down" size={14} color={COLORS.accent} />
              </Pressable>
            </Link>
            <Text style={styles.progress}>
              {t('swipe.progress', { sorted: counts.sorted, total: ids.length })}
            </Text>
          </View>
          <View
            style={styles.bar}
            accessible
            accessibilityLabel={[
              t('swipe.keepCount', { count: counts.keep }),
              t('swipe.deleteCount', { count: counts.delete }),
              t('swipe.skipCount', { count: counts.skipped }),
            ].join(', ')}
          >
            {[
              { key: 'keep', count: counts.keep, color: ACTION_COLORS.keep },
              { key: 'delete', count: counts.delete, color: ACTION_COLORS.delete },
              { key: 'skip', count: counts.skipped, color: ACTION_COLORS.skip },
              {
                key: 'left',
                count: ids.length - counts.sorted - counts.skipped,
                color: COLORS.track,
              },
            ]
              .filter((s) => s.count > 0)
              .map((s) => (
                <View key={s.key} style={{ flex: s.count, backgroundColor: s.color }} />
              ))}
          </View>
          {limited && (
            <Pressable onPress={() => void presentPermissionsPicker(['photo', 'video'])}>
              <Text style={styles.link}>{t('library.limited')}</Text>
            </Pressable>
          )}
        </View>

        <View style={styles.deckArea}>
          <View style={styles.deck}>
            {current ? (
              <>
                {afterNext && <NextCard key={afterNext.id} item={afterNext} depth={2} />}
                {next && <NextCard key={next.id} item={next} depth={1} />}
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
                <Ionicons
                  name={ids.length === 0 ? 'images-outline' : 'sparkles'}
                  size={40}
                  color={COLORS.accent}
                />
                <Text style={styles.doneTitle}>
                  {ids.length === 0 ? t('swipe.nothingHere') : t('swipe.allSorted')}
                </Text>
                <Text style={styles.muted}>
                  {ids.length === 0
                    ? t('swipe.noMatch')
                    : t('swipe.markedForDeletion', { count: toDelete })}
                </Text>
                {toDelete > 0 && (
                  <Link href="/review" asChild>
                    <Pressable
                      style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
                    >
                      <Ionicons name="trash" size={17} color="#fff" />
                      <Text style={styles.primaryButtonText}>{t('swipe.reviewAndDelete')}</Text>
                    </Pressable>
                  </Link>
                )}
              </Centered>
            )}
          </View>
        </View>

        <Filmstrip
          recent={recent}
          current={current?.id}
          upcoming={queue.slice(1, 1 + STRIP_AHEAD)}
        />

        <ActionBar
          progress={progress}
          canUndo={canUndo}
          disabled={!current}
          onAction={(action) => cardRef.current?.swipe(action)}
          onUndo={handleUndo}
        />
      </SafeAreaView>
    </KeyboardShortcuts>
  );
}

/** Thumbnails shown on each side of the current photo in the strip. */
const STRIP_BEHIND = 3;
const STRIP_AHEAD = 3;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  header: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 26,
    gap: 10,
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  filter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
    boxShadow: '0px 4px 12px rgba(28, 23, 69, 0.08)',
  },
  filterText: { fontFamily: FONTS.bodyBold, fontSize: 13, color: COLORS.text, flexShrink: 1 },
  progress: { fontFamily: FONTS.bodyBold, fontSize: 14, color: COLORS.text },
  bar: {
    flexDirection: 'row',
    gap: 2,
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    backgroundColor: COLORS.track,
  },
  pressed: { opacity: 0.75, transform: [{ scale: 0.98 }] },
  primaryButton: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.delete,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 16,
  },
  primaryButtonText: { color: '#fff', fontFamily: FONTS.bodyBold, fontSize: 16 },
  // On a wide window (Mac, iPad) the card stays photo-sized, centered.
  deckArea: { flex: 1, paddingHorizontal: 20, alignItems: 'center' },
  deck: { flex: 1, width: '100%', maxWidth: 560 },
  doneTitle: { fontFamily: FONTS.display, fontSize: 26, color: COLORS.text, textAlign: 'center' },
  muted: { fontFamily: FONTS.body, fontSize: 15, color: COLORS.textMuted, textAlign: 'center' },
  link: { fontFamily: FONTS.bodySemiBold, fontSize: 14, color: COLORS.accent, textAlign: 'center' },
});
