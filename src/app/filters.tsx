import { router } from 'expo-router';
import { useMemo } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { countByKind, summarizeMonths, type Filter, type KindFilter } from '@/core';
import { kindLabel, monthLabel, useI18n } from '@/i18n';
import { useLibraryContext } from '@/state/LibraryContext';

const KINDS: KindFilter[] = ['all', 'photo', 'video', 'screenshot'];

export default function FiltersScreen() {
  const { items, filter, setFilter, state } = useLibraryContext();
  const i18n = useI18n();
  const { t, formatNumber } = i18n;
  const kindCounts = useMemo(() => countByKind(items), [items]);
  const months = useMemo(
    () => summarizeMonths(items, filter.kind, (id) => state.marks[id] !== undefined),
    [items, filter.kind, state.marks],
  );
  const unsortedForKind = months.reduce((sum, m) => sum + m.unsorted, 0);
  const totalForKind = months.reduce((sum, m) => sum + m.total, 0);

  const apply = (next: Filter) => {
    setFilter(next);
    router.back();
  };

  return (
    <FlatList
      data={months}
      keyExtractor={(m) => m.month}
      contentContainerStyle={styles.content}
      ListHeaderComponent={
        <View>
          <Text style={styles.section}>{t('filters.show')}</Text>
          <View style={styles.kinds}>
            {KINDS.map((kind) => {
              const selected = filter.kind === kind;
              return (
                <Pressable
                  key={kind}
                  onPress={() => setFilter({ kind, month: null })}
                  style={[styles.chip, selected && styles.chipSelected]}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                >
                  <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                    {kindLabel(i18n, kind)} · {formatNumber(kindCounts[kind])}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={styles.section}>{t('filters.month')}</Text>
          <MonthRow
            label={t('filters.allMonths')}
            unsorted={unsortedForKind}
            total={totalForKind}
            selected={filter.month === null}
            onPress={() => apply({ kind: filter.kind, month: null })}
          />
        </View>
      }
      renderItem={({ item: m }) => (
        <MonthRow
          label={monthLabel(i18n, m.month)}
          unsorted={m.unsorted}
          total={m.total}
          selected={filter.month === m.month}
          onPress={() => apply({ kind: filter.kind, month: m.month })}
        />
      )}
    />
  );
}

type MonthRowProps = {
  label: string;
  unsorted: number;
  total: number;
  selected: boolean;
  onPress: () => void;
};

function MonthRow({ label, unsorted, total, selected, onPress }: MonthRowProps) {
  const { t } = useI18n();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
      accessibilityRole="button"
      accessibilityState={{ selected }}
    >
      <View style={styles.rowText}>
        <Text style={styles.rowLabel}>{label}</Text>
        <Text style={styles.rowDetail}>
          {unsorted === 0
            ? t('filters.monthAllSorted', { count: total })
            : t('filters.monthLeft', { left: unsorted, total })}
        </Text>
      </View>
      {selected && <Text style={styles.check}>✓</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 32 },
  section: {
    marginTop: 20,
    marginBottom: 8,
    marginHorizontal: 16,
    fontSize: 13,
    fontWeight: '600',
    color: '#8e8e93',
    textTransform: 'uppercase',
  },
  kinds: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 16 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#c7c7cc',
  },
  chipSelected: { backgroundColor: '#007aff', borderColor: '#007aff' },
  chipText: { fontSize: 15, color: '#007aff' },
  chipTextSelected: { color: '#fff', fontWeight: '600' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#c7c7cc',
  },
  rowPressed: { backgroundColor: 'rgba(0,0,0,0.05)' },
  rowText: { flex: 1, gap: 2 },
  rowLabel: { fontSize: 17 },
  rowDetail: { fontSize: 14, color: '#8e8e93' },
  check: { fontSize: 18, color: '#007aff', fontWeight: '700' },
});
