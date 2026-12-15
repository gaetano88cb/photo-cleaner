import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  countByKind,
  parseMonthKey,
  summarizeMonths,
  type Filter,
  type KindFilter,
  type MonthSummary,
} from '@/core';
import { kindLabel, monthLabel, useI18n } from '@/i18n';
import { useLibraryContext } from '@/state/LibraryContext';
import { ACTION_COLORS } from '@/theme/actionColors';
import { COLORS, withAlpha } from '@/theme/colors';
import { FONTS } from '@/theme/fonts';

const KINDS: KindFilter[] = ['all', 'photo', 'video', 'screenshot'];
const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);

type Year = { year: number; months: Map<number, MonthSummary>; total: number; unsorted: number };

/** Months grouped by year, newest year first. Undated items are returned apart. */
function byYear(months: readonly MonthSummary[]): { years: Year[]; undated?: MonthSummary } {
  const years = new Map<number, Year>();
  let undated: MonthSummary | undefined;
  for (const m of months) {
    const parsed = parseMonthKey(m.month);
    if (!parsed) {
      undated = m;
      continue;
    }
    let year = years.get(parsed.year);
    if (!year) {
      year = { year: parsed.year, months: new Map(), total: 0, unsorted: 0 };
      years.set(parsed.year, year);
    }
    year.months.set(parsed.month, m);
    year.total += m.total;
    year.unsorted += m.unsorted;
  }
  return { years: [...years.values()].sort((a, b) => b.year - a.year), undated };
}

/**
 * Picks what to sort: a media type, then a month. Each year is a calendar of its months, filled
 * as they get sorted and green once done, so it shows at a glance where photos are left.
 */
export default function FiltersScreen() {
  const { items, filter, setFilter, state } = useLibraryContext();
  const i18n = useI18n();
  const { t, formatNumber } = i18n;
  const kindCounts = useMemo(() => countByKind(items), [items]);
  const months = useMemo(
    () => summarizeMonths(items, filter.kind, (id) => state.marks[id] !== undefined),
    [items, filter.kind, state.marks],
  );
  const { years, undated } = useMemo(() => byYear(months), [months]);
  const unsortedForKind = months.reduce((sum, m) => sum + m.unsorted, 0);

  const apply = (next: Filter) => {
    setFilter(next);
    router.back();
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.kinds}>
        {KINDS.map((kind) => {
          const selected = filter.kind === kind;
          return (
            <Pressable
              key={kind}
              onPress={() => setFilter({ kind, month: null })}
              style={({ pressed }) => [
                styles.chip,
                selected && styles.chipSelected,
                pressed && styles.pressed,
              ]}
              accessibilityRole="button"
              accessibilityState={{ selected }}
            >
              <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                {kindLabel(i18n, kind)}
              </Text>
              <Text style={[styles.chipCount, selected && styles.chipCountSelected]}>
                {formatNumber(kindCounts[kind])}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <WidePill
        label={t('filters.allMonths')}
        detail={t('filters.allMonthsDetail', { count: unsortedForKind })}
        selected={filter.month === null}
        onPress={() => apply({ kind: filter.kind, month: null })}
      />

      {years.map((year) => (
        <View key={year.year} style={styles.year}>
          <View style={styles.yearHeader}>
            <Text style={styles.yearTitle} accessibilityRole="header">
              {String(year.year)}
            </Text>
            <Text style={styles.muted}>
              {year.unsorted === 0
                ? t('filters.monthAllSorted', { count: year.total })
                : t('filters.monthLeft', { left: year.unsorted, total: year.total })}
            </Text>
          </View>
          <View style={styles.calendar}>
            {MONTHS.map((month) => {
              const summary = year.months.get(month);
              const name = i18n.formatMonthShort(month);
              if (!summary) {
                return (
                  <View key={month} style={[styles.tile, styles.tileEmpty]}>
                    <Text style={[styles.tileName, styles.tileNameEmpty]}>{name}</Text>
                  </View>
                );
              }
              return (
                <MonthTile
                  key={month}
                  name={name}
                  label={monthLabel(i18n, summary.month)}
                  summary={summary}
                  selected={filter.month === summary.month}
                  onPress={() => apply({ kind: filter.kind, month: summary.month })}
                />
              );
            })}
          </View>
        </View>
      ))}

      {undated && (
        <WidePill
          label={t('filters.noDate')}
          detail={
            undated.unsorted === 0
              ? t('filters.monthAllSorted', { count: undated.total })
              : t('filters.monthLeft', { left: undated.unsorted, total: undated.total })
          }
          selected={filter.month === undated.month}
          onPress={() => apply({ kind: filter.kind, month: undated.month })}
        />
      )}
    </ScrollView>
  );
}

type WidePillProps = { label: string; detail: string; selected: boolean; onPress: () => void };

function WidePill({ label, detail, selected, onPress }: WidePillProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.wide, selected && styles.selected, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={`${label}, ${detail}`}
    >
      <Text style={styles.wideLabel}>{label}</Text>
      <Text style={styles.wideDetail}>{detail}</Text>
      {selected && <Ionicons name="checkmark-circle" size={20} color={COLORS.accent} />}
    </Pressable>
  );
}

type MonthTileProps = {
  name: string;
  label: string;
  summary: MonthSummary;
  selected: boolean;
  onPress: () => void;
};

function MonthTile({ name, label, summary, selected, onPress }: MonthTileProps) {
  const { t } = useI18n();
  const { total, unsorted } = summary;
  const done = unsorted === 0;
  const detail = done
    ? t('filters.monthAllSorted', { count: total })
    : t('filters.monthLeft', { left: unsorted, total });
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.tile,
        done && styles.tileDone,
        selected && styles.selected,
        pressed && styles.pressed,
      ]}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={t('filters.monthTile', { month: label, detail })}
    >
      {!done && (
        <View style={[styles.fill, { height: `${((total - unsorted) / total) * 100}%` }]} />
      )}
      <Text style={styles.tileName}>{name}</Text>
      <View style={styles.tileFooter}>
        {done && <Ionicons name="checkmark" size={12} color={DONE_TEXT} />}
        <Text style={[styles.tileDetail, done && { color: DONE_TEXT }]} numberOfLines={1}>
          {done ? String(total) : t('filters.leftShort', { count: unsorted })}
        </Text>
      </View>
    </Pressable>
  );
}

const DONE_TEXT = '#1f8f43';

const styles = StyleSheet.create({
  screen: { backgroundColor: COLORS.background },
  content: {
    padding: 16,
    paddingBottom: 40,
    gap: 14,
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
  },
  pressed: { opacity: 0.75, transform: [{ scale: 0.97 }] },
  muted: { fontFamily: FONTS.bodySemiBold, fontSize: 13, color: COLORS.textMuted },

  kinds: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: COLORS.surface,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 9,
    boxShadow: '0px 4px 12px rgba(28, 23, 69, 0.06)',
  },
  chipSelected: { backgroundColor: COLORS.night },
  chipText: { fontFamily: FONTS.bodyBold, fontSize: 14, color: COLORS.text },
  chipTextSelected: { color: COLORS.onNight },
  chipCount: { fontFamily: FONTS.bodyBold, fontSize: 14, color: COLORS.accent },
  chipCountSelected: { color: '#b8b0ff' },

  wide: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 13,
    boxShadow: '0px 4px 12px rgba(28, 23, 69, 0.06)',
  },
  wideLabel: { flex: 1, fontFamily: FONTS.bodyBold, fontSize: 15, color: COLORS.text },
  wideDetail: { fontFamily: FONTS.bodyBold, fontSize: 14, color: COLORS.accent },
  selected: { borderWidth: 2.5, borderColor: COLORS.accent },

  year: { gap: 10, marginTop: 6 },
  yearHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  yearTitle: { fontFamily: FONTS.display, fontSize: 26, color: COLORS.text },
  calendar: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tile: {
    // Four per row: a quarter of the width, less the gaps between them.
    width: '23%',
    flexGrow: 1,
    height: 78,
    borderRadius: 16,
    padding: 10,
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    overflow: 'hidden',
    boxShadow: '0px 4px 12px rgba(28, 23, 69, 0.05)',
  },
  tileDone: { backgroundColor: withAlpha(ACTION_COLORS.keep, 0.12) },
  tileEmpty: {
    backgroundColor: 'transparent',
    boxShadow: 'none',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: COLORS.border,
  },
  fill: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: withAlpha(COLORS.accent, 0.12),
  },
  tileName: { fontFamily: FONTS.display, fontSize: 17, color: COLORS.text },
  tileNameEmpty: { color: COLORS.unseen },
  tileFooter: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  tileDetail: { fontFamily: FONTS.bodyBold, fontSize: 12, color: COLORS.textMuted, flexShrink: 1 },
});
