import type { LibraryItem, MediaKind } from './library';
import type { MarksState } from './marks';

export type KindStats = { total: number; left: number };

export type LibraryStats = {
  total: number;
  keep: number;
  delete: number;
  /** Seen but put off for later, with no decision yet. */
  skipped: number;
  /** Never shown yet: no decision and not skipped. */
  unseen: number;
  /** Items with a keep or delete decision. */
  sorted: number;
  /** Share of items with a decision, from 0 to 1. */
  progress: number;
  /** Per media type: how many items, and how many still have no decision. */
  byKind: Record<MediaKind, KindStats>;
};

/** Counts what the dashboard shows, for items that are still in the library. */
export function summarizeLibrary(items: readonly LibraryItem[], state: MarksState): LibraryStats {
  const skippedIds = new Set(state.skipped);
  const stats: LibraryStats = {
    total: items.length,
    keep: 0,
    delete: 0,
    skipped: 0,
    unseen: 0,
    sorted: 0,
    progress: 0,
    byKind: {
      photo: { total: 0, left: 0 },
      video: { total: 0, left: 0 },
      screenshot: { total: 0, left: 0 },
    },
  };
  for (const item of items) {
    const kind = stats.byKind[item.kind];
    kind.total += 1;
    const decision = state.marks[item.id];
    if (decision) {
      stats[decision] += 1;
      stats.sorted += 1;
    } else {
      kind.left += 1;
      if (skippedIds.has(item.id)) stats.skipped += 1;
      else stats.unseen += 1;
    }
  }
  stats.progress = stats.total === 0 ? 0 : stats.sorted / stats.total;
  return stats;
}

/** What the grid screen lists: items marked keep, marked delete, or skipped. */
export type MarkedGroup = 'keep' | 'delete' | 'skip';

export function parseMarkedGroup(value: unknown): MarkedGroup {
  return value === 'keep' || value === 'skip' ? value : 'delete';
}

/** Ids in a group, in library order. */
export function idsInGroup(
  ids: readonly string[],
  state: MarksState,
  group: MarkedGroup,
): string[] {
  if (group === 'skip') {
    const skipped = new Set(state.skipped);
    return ids.filter((id) => state.marks[id] === undefined && skipped.has(id));
  }
  return ids.filter((id) => state.marks[id] === group);
}
