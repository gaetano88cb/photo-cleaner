import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { createContext, useState } from 'react';

import {
  initialMarksState,
  marksReducer,
  type Decision,
  type LibraryItem,
  type MarksAction,
  type MarksState,
} from '@/core';

// A fake photo library behind the core's PhotoLibrary port. Ids in mockStillThere survive a
// delete request, like items Photos refuses to remove.
const mockRequestDelete = jest.fn<(ids: readonly string[]) => Promise<void>>();
let mockStillThere = new Set<string>();
const mockBack = jest.fn();
const mockPush = jest.fn();
let mockParams: { show?: string; kind?: string; month?: string } = {};
const mockAfterDelete = jest.fn();
const mockLibraryContext = createContext<object>({});

jest.mock('@/platform', () => ({
  photoLibrary: {
    requestDelete: (ids: readonly string[]) => mockRequestDelete(ids),
    exists: async (id: string) => mockStillThere.has(id),
  },
  LIBRARY_IMAGE_CACHE: 'memory',
  thumbnailSource: (id: string) => ({ uri: id }),
}));
jest.mock('expo-router', () => ({
  router: { back: () => mockBack(), push: (href: string) => mockPush(href) },
  Stack: { Screen: () => null },
  useLocalSearchParams: () => mockParams,
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));
jest.mock('@/state/LibraryContext', () => ({
  useLibraryContext: () =>
    jest.requireActual<typeof import('react')>('react').use(mockLibraryContext),
}));

// Imported after the mocks above.
// eslint-disable-next-line import/first
import ReviewScreen from '../review';

const items: LibraryItem[] = [
  ...['a', 'b', 'c'].map((id): LibraryItem => ({
    id,
    kind: 'photo',
    creationTime: null,
    duration: null,
  })),
  { id: 'v', kind: 'video', creationTime: null, duration: 12 },
];

/** Renders the screen with real marks state, so taps update what the screen shows. */
function Harness({ initial }: { initial: MarksState }) {
  const [state, setState] = useState(initial);
  const value = {
    items,
    library: { status: 'ready', items },
    state,
    decide: (id: string, decision: Decision) =>
      setState((s) => marksReducer(s, { type: 'decide', id, decision })),
    afterDelete: mockAfterDelete,
  };
  return (
    <mockLibraryContext.Provider value={value}>
      <ReviewScreen />
    </mockLibraryContext.Provider>
  );
}

const apply = (...actions: MarksAction[]) => actions.reduce(marksReducer, initialMarksState);

const marked = (...ids: string[]) =>
  ids.reduce(
    (s, id) => marksReducer(s, { type: 'decide', id, decision: 'delete' }),
    initialMarksState,
  );

describe('ReviewScreen', () => {
  beforeEach(() => {
    mockRequestDelete.mockReset();
    mockRequestDelete.mockResolvedValue(undefined);
    mockStillThere = new Set();
    mockBack.mockReset();
    mockAfterDelete.mockReset();
    mockPush.mockReset();
    mockParams = {};
  });

  it('shows an empty state when nothing is marked', async () => {
    await render(<Harness initial={initialMarksState} />);
    expect(screen.getByText('Nothing to delete')).toBeOnTheScreen();
  });

  it('lets the user keep an item before deleting the rest', async () => {
    await render(<Harness initial={marked('a', 'b')} />);
    expect(screen.getByText('Delete 2 items')).toBeOnTheScreen();

    const tiles = screen.getAllByRole('button', { name: 'Marked for deletion. Tap to keep' });
    await fireEvent.press(tiles[1]);
    expect(screen.getByText('Delete 1 item')).toBeOnTheScreen();

    await fireEvent.press(screen.getByText('Delete 1 item'));
    await waitFor(() => expect(mockBack).toHaveBeenCalled());
    expect(mockRequestDelete).toHaveBeenCalledWith(['a']);
    expect(mockAfterDelete).toHaveBeenCalledWith(['a']);
  });

  it('keeps a whole month in one tap, and can mark it again', async () => {
    await render(<Harness initial={marked('a', 'b')} />);
    expect(screen.getByRole('header', { name: '2 to delete' })).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Keep every item from No date' }));
    expect(screen.getByText('Delete 0 items')).toBeOnTheScreen();
    expect(screen.getAllByRole('button', { name: 'Kept. Tap to delete' })).toHaveLength(2);

    await fireEvent.press(
      screen.getByRole('button', { name: 'Mark every item from No date for deletion' }),
    );
    expect(screen.getByText('Delete 2 items')).toBeOnTheScreen();
  });

  it('keeps items marked and explains when Photos does not delete them', async () => {
    mockStillThere = new Set(['b']);
    await render(<Harness initial={marked('a', 'b')} />);

    await fireEvent.press(screen.getByText('Delete 2 items'));

    expect(
      await screen.findByText(
        '1 of 2 items was not deleted by Photos. It is still marked, so you can try again.',
      ),
    ).toBeOnTheScreen();
    expect(mockAfterDelete).toHaveBeenCalledWith(['a']);
    expect(mockBack).not.toHaveBeenCalled();
  });

  it('shows no error when the user cancels the iOS confirmation', async () => {
    mockRequestDelete.mockRejectedValue(
      new Error('The operation was cancelled (PHPhotosErrorDomain 3072)'),
    );
    await render(<Harness initial={marked('a')} />);

    await fireEvent.press(screen.getByText('Delete 1 item'));

    await waitFor(() => expect(screen.getByText('Delete 1 item')).toBeOnTheScreen());
    expect(screen.queryByText(/cancelled/)).toBeNull();
    expect(mockAfterDelete).not.toHaveBeenCalled();
  });

  it('lists kept items and lets the user move one to the deletion review', async () => {
    mockParams = { show: 'keep' };
    const initial = ['a', 'b'].reduce(
      (st, id) => marksReducer(st, { type: 'decide', id, decision: 'keep' }),
      marksReducer(initialMarksState, { type: 'decide', id: 'c', decision: 'delete' }),
    );
    await render(<Harness initial={initial} />);

    const tiles = screen.getAllByRole('button', { name: 'Kept. Tap to delete' });
    expect(tiles).toHaveLength(2);
    expect(screen.queryByText(/^Delete/)).toBeNull();

    await fireEvent.press(tiles[0]);
    await fireEvent.press(screen.getByText('1 marked for deletion · Review'));
    expect(mockPush).toHaveBeenCalledWith('/review');
  });

  it('lists skipped items that have no decision yet', async () => {
    mockParams = { show: 'skip' };
    const initial = marksReducer(marksReducer(initialMarksState, { type: 'skip', id: 'a' }), {
      type: 'skip',
      id: 'b',
    });
    await render(
      <Harness initial={marksReducer(initial, { type: 'decide', id: 'b', decision: 'keep' })} />,
    );

    const tiles = screen.getAllByRole('button', { name: 'Skipped. Tap to delete' });
    expect(tiles).toHaveLength(1);
    await fireEvent.press(tiles[0]);
    expect(
      screen.getByRole('button', { name: 'Marked for deletion. Tap to keep' }),
    ).toBeOnTheScreen();
  });

  it('lists every item of a type with its choice, and lets the user change it', async () => {
    mockParams = { kind: 'photo' };
    const initial = apply(
      { type: 'decide', id: 'a', decision: 'keep' },
      { type: 'decide', id: 'b', decision: 'delete' },
      { type: 'decide', id: 'c', decision: 'keep' },
      { type: 'decide', id: 'v', decision: 'keep' },
    );
    await render(<Harness initial={initial} />);

    expect(screen.getAllByRole('button', { name: 'Kept. Tap to delete' })).toHaveLength(2);
    const deleted = screen.getByRole('button', { name: 'Marked for deletion. Tap to keep' });
    expect(screen.queryByText(/^Delete/)).toBeNull();
    expect(screen.getByText('1 marked for deletion · Review')).toBeOnTheScreen();

    await fireEvent.press(deleted);
    expect(screen.getAllByRole('button', { name: 'Kept. Tap to delete' })).toHaveLength(3);
    expect(screen.queryByText(/marked for deletion · Review/)).toBeNull();
  });

  it('lists every item of a month (undated ones here) with its choice', async () => {
    mockParams = { month: 'unknown' };
    const initial = apply(
      { type: 'decide', id: 'a', decision: 'keep' },
      { type: 'decide', id: 'v', decision: 'delete' },
    );
    await render(<Harness initial={initial} />);

    expect(screen.getByRole('button', { name: 'Kept. Tap to delete' })).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: 'Marked for deletion. Tap to keep' }),
    ).toBeOnTheScreen();
    expect(screen.queryByText(/^Delete/)).toBeNull();
  });

  it('shows an empty state for each group', async () => {
    mockParams = { show: 'skip' };
    await render(<Harness initial={initialMarksState} />);
    expect(screen.getByText('Nothing skipped')).toBeOnTheScreen();
  });
});
