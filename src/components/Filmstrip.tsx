import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, View } from 'react-native';

import type { RecentChoice } from '@/core';
import { ACTION_COLORS } from '@/theme/actionColors';
import { COLORS } from '@/theme/colors';

import { Thumbnail } from './Thumbnail';

type Props = {
  /** The last items sorted or skipped, oldest first. */
  recent: readonly RecentChoice[];
  current: string | undefined;
  /** The items after the current one, in order. */
  upcoming: readonly string[];
};

const ICONS = { keep: 'checkmark', delete: 'close', skip: 'arrow-up' } as const;

/**
 * A strip of thumbnails around the photo being sorted: what was just decided (dimmed, with the
 * choice), the current photo, and what comes next. It helps with bursts of similar photos.
 * It centres on the current photo; on a narrow screen the ends are cut off.
 */
export function Filmstrip({ recent, current, upcoming }: Props) {
  if (current === undefined) return null;
  return (
    <View
      style={styles.strip}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {recent.map(({ id, action }) => (
        <View key={id} style={styles.cell}>
          <Thumbnail id={id} style={[styles.thumb, styles.past]} />
          <View style={[styles.mark, { backgroundColor: ACTION_COLORS[action] }]}>
            <Ionicons name={ICONS[action]} size={10} color="#fff" />
          </View>
        </View>
      ))}
      <Thumbnail id={current} style={[styles.thumb, styles.current]} />
      {upcoming.map((id) => (
        <Thumbnail key={id} id={id} style={styles.thumb} />
      ))}
    </View>
  );
}

const SIZE = 48;

const styles = StyleSheet.create({
  strip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: SIZE + 18,
    marginTop: 8,
    overflow: 'hidden',
  },
  cell: { width: SIZE, height: SIZE },
  thumb: { width: SIZE, height: SIZE, borderRadius: 12 },
  past: { opacity: 0.45 },
  current: {
    width: SIZE + 10,
    height: SIZE + 10,
    borderRadius: 14,
    borderWidth: 3,
    borderColor: COLORS.accent,
  },
  mark: {
    position: 'absolute',
    top: -3,
    right: -3,
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
