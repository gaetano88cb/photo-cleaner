import { describe, expect, it } from '@jest/globals';

import type { LibraryItem, MediaKind } from '../library';
import { initialMarksState, marksReducer, type MarksAction } from '../marks';
import { idsInGroup, parseMarkedGroup, summarizeLibrary } from '../stats';

const item = (id: string, kind: MediaKind = 'photo'): LibraryItem => ({
  id,
  kind,
  creationTime: null,
  duration: null,
});

const apply = (...actions: MarksAction[]) => actions.reduce(marksReducer, initialMarksState);

describe('summarizeLibrary', () => {
  it('counts an empty library', () => {
    const stats = summarizeLibrary([], initialMarksState);
    expect(stats).toMatchObject({ total: 0, sorted: 0, unseen: 0, progress: 0 });
  });

  it('splits items into kept, deleted, skipped and unseen', () => {
    const items = [item('a'), item('b', 'video'), item('c', 'screenshot'), item('d'), item('e')];
    const state = apply(
      { type: 'decide', id: 'a', decision: 'keep' },
      { type: 'decide', id: 'b', decision: 'delete' },
      { type: 'skip', id: 'c' },
      { type: 'decide', id: 'gone', decision: 'delete' },
    );

    const stats = summarizeLibrary(items, state);

    expect(stats).toMatchObject({
      total: 5,
      keep: 1,
      delete: 1,
      skipped: 1,
      unseen: 2,
      sorted: 2,
      progress: 0.4,
    });
    expect(stats.byKind).toEqual({
      photo: { total: 3, left: 2 },
      video: { total: 1, left: 0 },
      screenshot: { total: 1, left: 1 },
    });
  });

  it('does not count a skipped item as skipped once it has a decision', () => {
    const state = apply({ type: 'skip', id: 'a' }, { type: 'decide', id: 'a', decision: 'keep' });
    expect(summarizeLibrary([item('a')], state)).toMatchObject({ keep: 1, skipped: 0 });
  });
});

describe('idsInGroup', () => {
  const state = apply(
    { type: 'skip', id: 'c' },
    { type: 'decide', id: 'a', decision: 'delete' },
    { type: 'decide', id: 'b', decision: 'keep' },
  );
  const ids = ['a', 'b', 'c', 'd'];

  it('returns ids for each group in library order', () => {
    expect(idsInGroup(ids, state, 'delete')).toEqual(['a']);
    expect(idsInGroup(ids, state, 'keep')).toEqual(['b']);
    expect(idsInGroup(ids, state, 'skip')).toEqual(['c']);
  });
});

describe('parseMarkedGroup', () => {
  it('falls back to the deletion review', () => {
    expect(parseMarkedGroup('keep')).toBe('keep');
    expect(parseMarkedGroup('skip')).toBe('skip');
    expect(parseMarkedGroup(undefined)).toBe('delete');
    expect(parseMarkedGroup(['keep'])).toBe('delete');
  });
});
