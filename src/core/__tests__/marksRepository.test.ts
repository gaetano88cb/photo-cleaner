import { describe, expect, it } from '@jest/globals';

import {
  createMarksRepository,
  initialMarksState,
  marksReducer,
  MARKS_STORAGE_KEY,
} from '../index';
import { memoryStore } from '../testing/fakes';

describe('createMarksRepository', () => {
  it('starts empty when nothing is stored', async () => {
    const repository = createMarksRepository(memoryStore());
    await expect(repository.load()).resolves.toEqual(initialMarksState);
  });

  it('saves marks and loads them back', async () => {
    const store = memoryStore();
    const repository = createMarksRepository(store);
    const state = marksReducer(initialMarksState, { type: 'decide', id: 'a', decision: 'delete' });

    await repository.save(state);

    expect(store.data.has(MARKS_STORAGE_KEY)).toBe(true);
    await expect(createMarksRepository(store).load()).resolves.toEqual(state);
  });

  it('keeps the storage key existing users already have', () => {
    expect(MARKS_STORAGE_KEY).toBe('photo-cleaner/marks/v1');
  });

  it('ignores corrupt data instead of failing', async () => {
    const repository = createMarksRepository(memoryStore({ [MARKS_STORAGE_KEY]: '{not json' }));
    await expect(repository.load()).resolves.toEqual(initialMarksState);
  });
});
