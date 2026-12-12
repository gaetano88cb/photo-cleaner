import { describe, expect, it } from '@jest/globals';

import {
  countMarks,
  HISTORY_LIMIT,
  initialMarksState,
  marksReducer,
  parseMarksState,
  unsortedIds,
  type MarksState,
} from '../marks';

const decide = (state: MarksState, id: string, decision: 'keep' | 'delete') =>
  marksReducer(state, { type: 'decide', id, decision });

describe('marksReducer', () => {
  it('records a decision and adds it to history', () => {
    const state = decide(initialMarksState, 'a', 'keep');
    expect(state.marks).toEqual({ a: 'keep' });
    expect(state.history).toEqual(['a']);
  });

  it('undo removes the most recent decision only', () => {
    let state = decide(initialMarksState, 'a', 'keep');
    state = decide(state, 'b', 'delete');
    state = marksReducer(state, { type: 'undo' });
    expect(state.marks).toEqual({ a: 'keep' });
    expect(state.history).toEqual(['a']);
  });

  it('undo with no history returns the same state', () => {
    expect(marksReducer(initialMarksState, { type: 'undo' })).toBe(initialMarksState);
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
});

describe('unsortedIds', () => {
  it('keeps order and skips sorted ids', () => {
    expect(unsortedIds(['a', 'b', 'c', 'd'], { b: 'keep', d: 'delete' })).toEqual(['a', 'c']);
  });

  it('puts an undone photo back at the front of the queue', () => {
    const ids = ['a', 'b', 'c'];
    let state = decide(initialMarksState, 'a', 'keep');
    state = decide(state, 'b', 'delete');
    state = marksReducer(state, { type: 'undo' });
    expect(unsortedIds(ids, state.marks)[0]).toBe('b');
  });
});

describe('countMarks', () => {
  it('ignores marks for photos no longer in the library', () => {
    expect(countMarks(['a', 'b', 'c'], { a: 'keep', b: 'delete', gone: 'delete' })).toEqual({
      keep: 1,
      delete: 1,
      sorted: 2,
    });
  });
});

describe('parseMarksState', () => {
  it('returns empty state for missing or invalid data', () => {
    expect(parseMarksState(null)).toEqual(initialMarksState);
    expect(parseMarksState('not json')).toEqual(initialMarksState);
    expect(parseMarksState('42')).toEqual(initialMarksState);
  });

  it('drops unknown decisions and history entries without a mark', () => {
    const raw = JSON.stringify({
      marks: { a: 'keep', b: 'maybe', c: 'delete' },
      history: ['a', 'b', 'c', 7],
    });
    expect(parseMarksState(raw)).toEqual({
      marks: { a: 'keep', c: 'delete' },
      history: ['a', 'c'],
    });
  });

  it('round-trips a saved state', () => {
    const state = decide(decide(initialMarksState, 'a', 'keep'), 'b', 'delete');
    expect(parseMarksState(JSON.stringify(state))).toEqual(state);
  });
});
