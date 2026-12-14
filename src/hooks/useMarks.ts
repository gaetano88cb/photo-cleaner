import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';

import { initialMarksState, marksReducer, type Decision, type MarksRepository } from '@/core';
import { marksRepository } from '@/platform';

/**
 * Keep/delete decisions and skips, saved on the device so sorting can resume later. The rules
 * live in the core's reducer; this hook only connects it to React and to storage.
 */
export function useMarks(repository: MarksRepository = marksRepository) {
  const [state, dispatch] = useReducer(marksReducer, initialMarksState);
  const [loaded, setLoaded] = useState(false);
  const skipNextSave = useRef(true);

  useEffect(() => {
    let cancelled = false;
    repository
      .load()
      .then((stored) => {
        if (!cancelled) dispatch({ type: 'hydrate', state: stored });
      })
      .catch((error: unknown) => console.warn('Could not load saved marks', error))
      .finally(() => {
        if (!cancelled) setLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [repository]);

  useEffect(() => {
    if (!loaded) return;
    // The first render after loading only reflects what was just read.
    if (skipNextSave.current) {
      skipNextSave.current = false;
      return;
    }
    repository.save(state).catch((error: unknown) => console.warn('Could not save marks', error));
  }, [loaded, state, repository]);

  const decide = useCallback((id: string, decision: Decision) => {
    dispatch({ type: 'decide', id, decision });
  }, []);
  const skip = useCallback((id: string) => dispatch({ type: 'skip', id }), []);
  const undo = useCallback(() => dispatch({ type: 'undo' }), []);
  const forget = useCallback((ids: readonly string[]) => dispatch({ type: 'forget', ids }), []);

  return useMemo(
    () => ({ loaded, state, canUndo: state.history.length > 0, decide, skip, undo, forget }),
    [loaded, state, decide, skip, undo, forget],
  );
}
