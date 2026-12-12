import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';

import { initialMarksState, marksReducer, type Decision } from '@/lib/marks';
import { loadMarks, saveMarks } from '@/lib/storage';

/** Keep/delete decisions and skips, saved on the device so sorting can resume later. */
export function useMarks() {
  const [state, dispatch] = useReducer(marksReducer, initialMarksState);
  const [loaded, setLoaded] = useState(false);
  const skipNextSave = useRef(true);

  useEffect(() => {
    let cancelled = false;
    loadMarks()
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
  }, []);

  useEffect(() => {
    if (!loaded) return;
    // The first render after loading only reflects what was just read.
    if (skipNextSave.current) {
      skipNextSave.current = false;
      return;
    }
    saveMarks(state).catch((error: unknown) => console.warn('Could not save marks', error));
  }, [loaded, state]);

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
