import { parseMarksState, type MarksState } from './marks';
import type { KeyValueStore } from './ports';

/** Storage key for saved marks. Changing it would lose every user's progress. */
export const MARKS_STORAGE_KEY = 'photo-cleaner/marks/v1';

/** Loads and saves the user's marks. */
export interface MarksRepository {
  /** The saved marks, or empty state when nothing valid is stored. */
  load(): Promise<MarksState>;
  save(state: MarksState): Promise<void>;
}

/** Keeps marks as JSON in any key-value store. */
export function createMarksRepository(store: KeyValueStore): MarksRepository {
  return {
    load: async () => parseMarksState(await store.getItem(MARKS_STORAGE_KEY)),
    save: (state) => store.setItem(MARKS_STORAGE_KEY, JSON.stringify(state)),
  };
}
