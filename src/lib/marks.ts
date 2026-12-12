export type Decision = 'keep' | 'delete';

export type MarksState = {
  /** Decision for each asset id the user has sorted. */
  marks: Record<string, Decision>;
  /** Asset ids in the order they were sorted, newest last. Used for undo. */
  history: string[];
};

export type MarksAction =
  | { type: 'hydrate'; state: MarksState }
  | { type: 'decide'; id: string; decision: Decision }
  | { type: 'undo' };

/** How many past decisions can be undone. */
export const HISTORY_LIMIT = 100;

export const initialMarksState: MarksState = { marks: {}, history: [] };

export function marksReducer(state: MarksState, action: MarksAction): MarksState {
  switch (action.type) {
    case 'hydrate':
      return action.state;
    case 'decide': {
      const history = state.history.filter((id) => id !== action.id);
      history.push(action.id);
      return {
        marks: { ...state.marks, [action.id]: action.decision },
        history: history.slice(-HISTORY_LIMIT),
      };
    }
    case 'undo': {
      const last = state.history[state.history.length - 1];
      if (last === undefined) return state;
      const { [last]: _removed, ...marks } = state.marks;
      return { marks, history: state.history.slice(0, -1) };
    }
  }
}

/** Ids the user has not sorted yet, in their original order. */
export function unsortedIds(ids: readonly string[], marks: MarksState['marks']): string[] {
  return ids.filter((id) => marks[id] === undefined);
}

export type MarkCounts = { keep: number; delete: number; sorted: number };

/** Counts decisions, only for ids that still exist in the library. */
export function countMarks(ids: readonly string[], marks: MarksState['marks']): MarkCounts {
  const counts: MarkCounts = { keep: 0, delete: 0, sorted: 0 };
  for (const id of ids) {
    const decision = marks[id];
    if (decision) {
      counts[decision] += 1;
      counts.sorted += 1;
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
    const { marks, history } = value as Partial<MarksState>;
    const cleanMarks: Record<string, Decision> = {};
    if (marks && typeof marks === 'object') {
      for (const [id, decision] of Object.entries(marks)) {
        if (decision === 'keep' || decision === 'delete') cleanMarks[id] = decision;
      }
    }
    const cleanHistory = Array.isArray(history)
      ? history.filter((id): id is string => typeof id === 'string' && id in cleanMarks)
      : [];
    return { marks: cleanMarks, history: cleanHistory.slice(-HISTORY_LIMIT) };
  } catch {
    return initialMarksState;
  }
}
