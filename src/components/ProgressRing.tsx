import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

/** Named `count`, not `value`: Reanimated's Babel plugin treats `x.value` in styles as a shared value. */
export type RingSegment = { key: string; count: number; color: string };

type Props = {
  segments: RingSegment[];
  total: number;
  size: number;
  strokeWidth: number;
  trackColor: string;
  /** Shown in the middle of the ring. */
  children?: ReactNode;
};

/** Gap between two segments, in points along the ring. */
const GAP = 3;

/** A donut chart: one arc per segment, in order, clockwise from the top. */
export function ProgressRing({ segments, total, size, strokeWidth, trackColor, children }: Props) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const visible = total > 0 ? segments.filter((s) => s.count > 0) : [];
  const gap = visible.length > 1 ? GAP : 0;

  const arcs: { key: string; color: string; dash: number; offset: number }[] = [];
  let start = 0;
  for (const s of visible) {
    const length = (s.count / total) * circumference;
    arcs.push({ key: s.key, color: s.color, dash: Math.max(length - gap, 0.01), offset: -start });
    start += length;
  }

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={trackColor}
          strokeWidth={strokeWidth}
          fill="none"
        />
        {arcs.map((a) => (
          <Circle
            key={a.key}
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={a.color}
            strokeWidth={strokeWidth}
            strokeDasharray={`${a.dash} ${circumference}`}
            strokeDashoffset={a.offset}
            fill="none"
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        ))}
      </Svg>
      <View style={styles.center}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
