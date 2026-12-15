export type Decision = 'keep' | 'delete';

/** Anything the user can do with the current photo. Skip leaves it unmarked. */
export type SwipeAction = Decision | 'skip';

export type MarksState = {
  /** Decision for each asset id the user has sorted. */
  marks: Record<string, Decision>;
  /** Unmarked ids the user chose to look at later, oldest skip first. */
  skipped: string[];
  /** Ids in the order they were decided or skipped, newest last. Used for undo. */
  history: string[];
};

export type MarksAction =
  | { type: 'hydrate'; state: MarksState }
  | { type: 'decide'; id: string; decision: Decision }
  | { type: 'skip'; id: string }
  | { type: 'undo' }
  | { type: 'forget'; ids: readonly string[] };

/** How many past actions can be undone. */
export const HISTORY_LIMIT = 100;

export const initialMarksState: MarksState = { marks: {}, skipped: [], history: [] };

function pushHistory(history: string[], id: string): string[] {
  return [...history.filter((h) => h !== id), id].slice(-HISTORY_LIMIT);
}

export function marksReducer(state: MarksState, action: MarksAction): MarksState {
  switch (action.type) {
    case 'hydrate':
      return action.state;
    case 'decide':
      return {
        marks: { ...state.marks, [action.id]: action.decision },
        skipped: state.skipped.filter((id) => id !== action.id),
        history: pushHistory(state.history, action.id),
      };
    case 'skip':
      return {
        marks: state.marks,
        skipped: [...state.skipped.filter((id) => id !== action.id), action.id],
        history: pushHistory(state.history, action.id),
      };
    case 'forget': {
      // Items that no longer exist in the library, e.g. after they were deleted.
      const gone = new Set(action.ids);
      const marks: Record<string, Decision> = {};
      for (const [id, decision] of Object.entries(state.marks)) {
        if (!gone.has(id)) marks[id] = decision;
      }
      return {
        marks,
        skipped: state.skipped.filter((id) => !gone.has(id)),
        history: state.history.filter((id) => !gone.has(id)),
      };
    }
    case 'undo': {
      const last = state.history[state.history.length - 1];
      if (last === undefined) return state;
      const history = state.history.slice(0, -1);
      if (last in state.marks) {
        const { [last]: _removed, ...marks } = state.marks;
        return { ...state, marks, history };
      }
      return { ...state, skipped: state.skipped.filter((id) => id !== last), history };
    }
  }
}

/**
 * The order photos are shown in: unsorted photos in library order first, then skipped photos
 * in the order they were skipped.
 */
export function queueIds(ids: readonly string[], state: MarksState): string[] {
  const skipped = new Set(state.skipped);
  const present = new Set(ids);
  const fresh = ids.filter((id) => state.marks[id] === undefined && !skipped.has(id));
  const later = state.skipped.filter((id) => present.has(id) && state.marks[id] === undefined);
  return [...fresh, ...later];
}

export type RecentChoice = { id: string; action: SwipeAction };

/**
 * The last `limit` items among `ids` that were sorted or skipped, oldest first, with what was
 * chosen. Undo takes an item off this list, since it follows the undo history.
 */
export function recentChoices(
  ids: readonly string[],
  state: MarksState,
  limit: number,
): RecentChoice[] {
  const present = new Set(ids);
  const seen = new Set<string>();
  const recent: RecentChoice[] = [];
  for (let i = state.history.length - 1; i >= 0 && recent.length < limit; i--) {
    const id = state.history[i];
    if (!present.has(id) || seen.has(id)) continue;
    seen.add(id);
    recent.unshift({ id, action: state.marks[id] ?? 'skip' });
  }
  return recent;
}

/** Ids marked for deletion that are still in the library, in library order. */
export function idsMarkedForDeletion(ids: readonly string[], state: MarksState): string[] {
  return ids.filter((id) => state.marks[id] === 'delete');
}

export type MarkCounts = { keep: number; delete: number; sorted: number; skipped: number };

/** Counts decisions and skips, only for ids that still exist in the library. */
export function countMarks(ids: readonly string[], state: MarksState): MarkCounts {
  const counts: MarkCounts = { keep: 0, delete: 0, sorted: 0, skipped: 0 };
  const skipped = new Set(state.skipped);
  for (const id of ids) {
    const decision = state.marks[id];
    if (decision) {
      counts[decision] += 1;
      counts.sorted += 1;
    } else if (skipped.has(id)) {
      counts.skipped += 1;
    }
  }
  return counts;
}

/** Parses stored state, falling back to empty state for anything malformed. */
export function parseMarksState(raw: string | null): MarksState {
  if (!raw) return initialMarksState;
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== 'object' || value === null) return initialMarksState;
    const { marks, skipped, history } = value as Partial<Record<keyof MarksState, unknown>>;
    const cleanMarks: Record<string, Decision> = {};
    if (marks && typeof marks === 'object') {
      for (const [id, decision] of Object.entries(marks)) {
        if (decision === 'keep' || decision === 'delete') cleanMarks[id] = decision;
      }
    }
    const cleanSkipped = Array.isArray(skipped)
      ? [...new Set(skipped)].filter(
          (id): id is string => typeof id === 'string' && !(id in cleanMarks),
        )
      : [];
    const known = new Set([...Object.keys(cleanMarks), ...cleanSkipped]);
    const cleanHistory = Array.isArray(history)
      ? history.filter((id): id is string => typeof id === 'string' && known.has(id))
      : [];
    return {
      marks: cleanMarks,
      skipped: cleanSkipped,
      history: cleanHistory.slice(-HISTORY_LIMIT),
    };
  } catch {
    return initialMarksState;
  }
}
