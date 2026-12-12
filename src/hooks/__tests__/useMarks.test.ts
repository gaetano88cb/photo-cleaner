import AsyncStorage from '@react-native-async-storage/async-storage';
import { beforeEach, describe, expect, it } from '@jest/globals';
import { act, renderHook, waitFor } from '@testing-library/react-native';

import { useMarks } from '../useMarks';

const KEY = 'photo-cleaner/marks/v1';

describe('useMarks', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('starts empty when nothing is saved', async () => {
    const { result } = await renderHook(() => useMarks());
    await waitFor(() => expect(result.current.loaded).toBe(true));
    expect(result.current.state.marks).toEqual({});
    expect(result.current.canUndo).toBe(false);
  });

  it('saves decisions and restores them in a new session', async () => {
    const first = await renderHook(() => useMarks());
    await waitFor(() => expect(first.result.current.loaded).toBe(true));

    await act(() => {
      first.result.current.decide('a', 'delete');
      first.result.current.skip('b');
    });
    await waitFor(async () => expect(await AsyncStorage.getItem(KEY)).toContain('"a":"delete"'));
    await first.unmount();

    const second = await renderHook(() => useMarks());
    await waitFor(() => expect(second.result.current.loaded).toBe(true));
    expect(second.result.current.state).toEqual({
      marks: { a: 'delete' },
      skipped: ['b'],
      history: ['a', 'b'],
    });
    expect(second.result.current.canUndo).toBe(true);
  });

  it('does not overwrite saved marks with the empty state while loading', async () => {
    await AsyncStorage.setItem(KEY, JSON.stringify({ marks: { a: 'keep' }, history: ['a'] }));
    const { result } = await renderHook(() => useMarks());
    await waitFor(() => expect(result.current.loaded).toBe(true));
    expect(JSON.parse((await AsyncStorage.getItem(KEY)) ?? '{}').marks).toEqual({ a: 'keep' });
  });
});
