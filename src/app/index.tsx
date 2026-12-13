import { presentPermissionsPicker } from 'expo-media-library';
import { router, type Href } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { LibraryGate } from '@/components/LibraryGate';
import { ACTION_COLORS } from '@/lib/actionColors';
import { ALL_FILTER, kindLabel } from '@/lib/filters';
import type { MediaKind } from '@/lib/library';
import { summarizeLibrary } from '@/lib/stats';
import { useLibraryContext } from '@/state/LibraryContext';

const UNSEEN_COLOR = '#d1d1d6';
const KINDS: MediaKind[] = ['photo', 'video', 'screenshot'];

export default function DashboardRoute() {
  return (
    <LibraryGate>
      <Dashboard />
    </LibraryGate>
  );
}

function Dashboard() {
  const { items, state, limited, setFilter } = useLibraryContext();
  const stats = useMemo(() => summarizeLibrary(items, state), [items, state]);
  const left = stats.unseen + stats.skipped;
  const percent = Math.floor(stats.progress * 100);

  const sortKind = (kind: MediaKind | 'all') => {
    setFilter({ ...ALL_FILTER, kind });
    router.push('/swipe');
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text style={styles.percent} accessibilityRole="header">
          {percent}% sorted
        </Text>
        <Text style={styles.muted}>
          {stats.sorted.toLocaleString()} of {stats.total.toLocaleString()} photos and videos
        </Text>
        <ProgressBar
          segments={[
            { count: stats.keep, color: ACTION_COLORS.keep },
            { count: stats.delete, color: ACTION_COLORS.delete },
            { count: stats.skipped, color: ACTION_COLORS.skip },
            { count: stats.unseen, color: UNSEEN_COLOR },
          ]}
          total={stats.total}
        />
      </View>

      <View style={styles.tiles}>
        <StatTile
          label="Kept"
          value={stats.keep}
          color={ACTION_COLORS.keep}
          href="/review?show=keep"
        />
        <StatTile
          label="To delete"
          value={stats.delete}
          color={ACTION_COLORS.delete}
          href="/review"
        />
        <StatTile
          label="Skipped"
          value={stats.skipped}
          color={ACTION_COLORS.skip}
          href="/review?show=skip"
        />
        <StatTile label="Not seen yet" value={stats.unseen} color="#8e8e93" href="/swipe" />
      </View>

      <Pressable
        style={({ pressed }) => [styles.primary, pressed && styles.pressed]}
        onPress={() => sortKind('all')}
        accessibilityRole="button"
      >
        <Text style={styles.primaryText}>
          {left === 0 ? 'All sorted 🎉' : stats.sorted === 0 ? 'Start sorting' : 'Continue sorting'}
        </Text>
        {left > 0 && <Text style={styles.primaryDetail}>{left.toLocaleString()} left</Text>}
      </Pressable>

      {stats.delete > 0 && (
        <Pressable
          style={({ pressed }) => [styles.secondary, pressed && styles.pressed]}
          onPress={() => router.push('/review')}
          accessibilityRole="button"
        >
          <Text style={styles.secondaryText}>
            Review and delete {stats.delete.toLocaleString()}{' '}
            {stats.delete === 1 ? 'item' : 'items'}
          </Text>
        </Pressable>
      )}

      <Text style={styles.section}>By type</Text>
      <View style={styles.list}>
        {KINDS.filter((kind) => stats.byKind[kind].total > 0).map((kind) => {
          const { total, left: kindLeft } = stats.byKind[kind];
          return (
            <Pressable
              key={kind}
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
              onPress={() => sortKind(kind)}
              accessibilityRole="button"
              accessibilityHint={`Sort ${kindLabel(kind).toLowerCase()} only`}
            >
              <Text style={styles.rowLabel}>{kindLabel(kind)}</Text>
              <Text style={styles.rowDetail}>
                {kindLeft === 0
                  ? `All ${total.toLocaleString()} sorted`
                  : `${kindLeft.toLocaleString()} left of ${total.toLocaleString()}`}
              </Text>
              <Text style={styles.chevron}>›</Text>
            </Pressable>
          );
        })}
      </View>

      {limited && (
        <Pressable onPress={() => void presentPermissionsPicker(['photo', 'video'])}>
          <Text style={styles.link}>You gave access to some items only. Choose more</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

/** Named `count`, not `value`: Reanimated's Babel plugin treats `x.value` in styles as a shared value. */
type Segment = { count: number; color: string };

function ProgressBar({ segments, total }: { segments: Segment[]; total: number }) {
  return (
    <View style={styles.bar}>
      {total > 0 &&
        segments
          .filter((s) => s.count > 0)
          .map((s) => <View key={s.color} style={{ flex: s.count, backgroundColor: s.color }} />)}
    </View>
  );
}

type StatTileProps = { label: string; value: number; color: string; href: Href };

function StatTile({ label, value, color, href }: StatTileProps) {
  return (
    <Pressable
      style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
      onPress={() => router.push(href)}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value.toLocaleString()}`}
    >
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={styles.tileValue}>{value.toLocaleString()}</Text>
      <Text style={styles.tileLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 12, paddingBottom: 40 },
  card: { backgroundColor: '#f2f2f7', borderRadius: 16, padding: 16, gap: 6 },
  percent: { fontSize: 34, fontWeight: '700' },
  muted: { fontSize: 15, color: '#666' },
  bar: {
    flexDirection: 'row',
    height: 12,
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: UNSEEN_COLOR,
    marginTop: 8,
    gap: 2,
  },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: {
    flexBasis: '47%',
    flexGrow: 1,
    backgroundColor: '#f2f2f7',
    borderRadius: 16,
    padding: 14,
    gap: 2,
  },
  dot: { width: 10, height: 10, borderRadius: 5, marginBottom: 6 },
  tileValue: { fontSize: 26, fontWeight: '700' },
  tileLabel: { fontSize: 15, color: '#666' },
  primary: {
    backgroundColor: '#007aff',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  primaryText: { color: '#fff', fontSize: 18, fontWeight: '600' },
  primaryDetail: { color: 'rgba(255,255,255,0.8)', fontSize: 14, marginTop: 2 },
  secondary: {
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: ACTION_COLORS.delete,
  },
  secondaryText: { color: ACTION_COLORS.delete, fontSize: 17, fontWeight: '600' },
  pressed: { opacity: 0.6 },
  section: {
    marginTop: 12,
    fontSize: 13,
    fontWeight: '600',
    color: '#8e8e93',
    textTransform: 'uppercase',
  },
  list: { backgroundColor: '#f2f2f7', borderRadius: 16, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#c7c7cc',
  },
  rowLabel: { fontSize: 17, flex: 1 },
  rowDetail: { fontSize: 15, color: '#8e8e93' },
  chevron: { fontSize: 22, color: '#c7c7cc' },
  link: { fontSize: 15, color: '#007aff', textAlign: 'center', marginTop: 8 },
});
