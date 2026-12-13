import { ACTION_COLORS } from '@/lib/actionColors';

/** Colors for the dashboard. Keep, delete and skip reuse the swipe screen's colors. */
export const COLORS = {
  background: '#f4f3f8',
  surface: '#ffffff',
  text: '#14122b',
  textMuted: '#6e6a85',
  border: '#e6e4ef',
  track: '#e9e7f1',
  /** Hero card gradient, from top left to bottom right. */
  heroFrom: '#1c1745',
  heroTo: '#4b3bc4',
  heroText: '#ffffff',
  heroMuted: 'rgba(255,255,255,0.72)',
  heroTrack: 'rgba(255,255,255,0.16)',
  unseen: '#a9a5bd',
  keep: ACTION_COLORS.keep,
  delete: ACTION_COLORS.delete,
  skip: ACTION_COLORS.skip,
} as const;

/** The same color at the given opacity, from a `#rrggbb` hex value. */
export function withAlpha(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}
