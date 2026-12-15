import { describe, expect, it } from '@jest/globals';

import {
  countMarks,
  HISTORY_LIMIT,
  idsMarkedForDeletion,
  initialMarksState,
  marksReducer,
  parseMarksState,
  queueIds,
  recentChoices,
  type MarksState,
} from '../marks';

const decide = (state: MarksState, id: string, decision: 'keep' | 'delete') =>
  marksReducer(state, { type: 'decide', id, decision });
const skip = (state: MarksState, id: string) => marksReducer(state, { type: 'skip', id });
const undo = (state: MarksState) => marksReducer(state, { type: 'undo' });

describe('marksReducer', () => {
  it('records a decision and adds it to history', () => {
    const state = decide(initialMarksState, 'a', 'keep');
    expect(state.marks).toEqual({ a: 'keep' });
    expect(state.history).toEqual(['a']);
  });

  it('undo removes the most recent decision only', () => {
    const state = undo(decide(decide(initialMarksState, 'a', 'keep'), 'b', 'delete'));
    expect(state.marks).toEqual({ a: 'keep' });
    expect(state.history).toEqual(['a']);
  });

  it('undo with no history returns the same state', () => {
    expect(undo(initialMarksState)).toBe(initialMarksState);
  });

  it('re-deciding an id moves it to the end of history without duplicates', () => {
    let state = decide(initialMarksState, 'a', 'keep');
    state = decide(state, 'b', 'keep');
    state = decide(state, 'a', 'delete');
    expect(state.marks).toEqual({ a: 'delete', b: 'keep' });
    expect(state.history).toEqual(['b', 'a']);
  });

  it('caps history but keeps every mark', () => {
    let state = initialMarksState;
    for (let i = 0; i < HISTORY_LIMIT + 5; i++) state = decide(state, `id${i}`, 'keep');
    expect(state.history).toHaveLength(HISTORY_LIMIT);
    expect(state.history[0]).toBe('id5');
    expect(Object.keys(state.marks)).toHaveLength(HISTORY_LIMIT + 5);
  });

  it('skip leaves the photo unmarked', () => {
    const state = skip(initialMarksState, 'a');
    expect(state.marks).toEqual({});
    expect(state.skipped).toEqual(['a']);
    expect(state.history).toEqual(['a']);
  });

  it('deciding a skipped photo removes it from skipped', () => {
    const state = decide(skip(initialMarksState, 'a'), 'a', 'delete');
    expect(state.skipped).toEqual([]);
    expect(state.marks).toEqual({ a: 'delete' });
  });

  it('undo reverts a skip', () => {
    const state = undo(skip(decide(initialMarksState, 'a', 'keep'), 'b'));
    expect(state.skipped).toEqual([]);
    expect(state.marks).toEqual({ a: 'keep' });
  });
});

describe('forget', () => {
  it('removes deleted items from marks, skips and history', () => {
    let state = decide(decide(initialMarksState, 'a', 'delete'), 'b', 'keep');
    state = skip(state, 'c');
    state = marksReducer(state, { type: 'forget', ids: ['a', 'c'] });
    expect(state).toEqual({ marks: { b: 'keep' }, skipped: [], history: ['b'] });
  });
});

describe('idsMarkedForDeletion', () => {
  it('returns marked items still in the library, in library order', () => {
    let state = decide(initialMarksState, 'c', 'delete');
    state = decide(state, 'a', 'delete');
    state = decide(state, 'b', 'keep');
    state = decide(state, 'gone', 'delete');
    expect(idsMarkedForDeletion(['a', 'b', 'c'], state)).toEqual(['a', 'c']);
  });
});

describe('queueIds', () => {
  it('keeps library order and leaves out sorted photos', () => {
    const state = decide(decide(initialMarksState, 'b', 'keep'), 'd', 'delete');
    expect(queueIds(['a', 'b', 'c', 'd'], state)).toEqual(['a', 'c']);
  });

  it('moves skipped photos to the end, in the order they were skipped', () => {
    const state = skip(skip(initialMarksState, 'b'), 'a');
    expect(queueIds(['a', 'b', 'c', 'd'], state)).toEqual(['c', 'd', 'b', 'a']);
  });

  it('skipping a photo again sends it to the back', () => {
    let state = skip(skip(initialMarksState, 'a'), 'b');
    state = skip(state, 'a');
    expect(queueIds(['a', 'b'], state)).toEqual(['b', 'a']);
  });

  it('puts an undone photo back at the front of the queue', () => {
    const ids = ['a', 'b', 'c'];
    expect(
      queueIds(ids, undo(decide(decide(initialMarksState, 'a', 'keep'), 'b', 'delete')))[0],
    ).toBe('b');
    expect(queueIds(ids, undo(skip(decide(initialMarksState, 'a', 'keep'), 'b')))[0]).toBe('b');
  });

  it('ignores skipped photos no longer in the library', () => {
    expect(queueIds(['a'], skip(initialMarksState, 'gone'))).toEqual(['a']);
  });
});

describe('countMarks', () => {
  it('counts only photos still in the library', () => {
    let state = decide(decide(initialMarksState, 'a', 'keep'), 'b', 'delete');
    state = decide(state, 'gone', 'delete');
    state = skip(state, 'c');
    expect(countMarks(['a', 'b', 'c', 'd'], state)).toEqual({
      keep: 1,
      delete: 1,
      sorted: 2,
      skipped: 1,
    });
  });
});

describe('parseMarksState', () => {
  it('returns empty state for missing or invalid data', () => {
    expect(parseMarksState(null)).toEqual(initialMarksState);
    expect(parseMarksState('not json')).toEqual(initialMarksState);
    expect(parseMarksState('42')).toEqual(initialMarksState);
  });

  it('drops unknown decisions and history entries it cannot undo', () => {
    const raw = JSON.stringify({
      marks: { a: 'keep', b: 'maybe', c: 'delete' },
      skipped: ['d', 'a', 5],
      history: ['a', 'b', 'c', 'd', 7],
    });
    expect(parseMarksState(raw)).toEqual({
      marks: { a: 'keep', c: 'delete' },
      skipped: ['d'],
      history: ['a', 'c', 'd'],
    });
  });

  it('reads state saved before skip existed', () => {
    const raw = JSON.stringify({ marks: { a: 'keep' }, history: ['a'] });
    expect(parseMarksState(raw)).toEqual({ marks: { a: 'keep' }, skipped: [], history: ['a'] });
  });

  it('round-trips a saved state', () => {
    const state = skip(decide(decide(initialMarksState, 'a', 'keep'), 'b', 'delete'), 'c');
    expect(parseMarksState(JSON.stringify(state))).toEqual(state);
  });
});

describe('recentChoices', () => {
  it('lists the last choices among the given ids, oldest first', () => {
    let state = decide(initialMarksState, 'a', 'keep');
    state = decide(state, 'b', 'delete');
    state = skip(state, 'c');
    state = decide(state, 'x', 'keep');
    expect(recentChoices(['a', 'b', 'c'], state, 2)).toEqual([
      { id: 'b', action: 'delete' },
      { id: 'c', action: 'skip' },
    ]);
  });

  it('follows undo', () => {
    const state = undo(decide(decide(initialMarksState, 'a', 'keep'), 'b', 'delete'));
    expect(recentChoices(['a', 'b'], state, 3)).toEqual([{ id: 'a', action: 'keep' }]);
  });
});
