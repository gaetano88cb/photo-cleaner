import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { createContext } from 'react';

import type { LibraryItem } from '@/lib/library';
import { initialMarksState, marksReducer, type MarksAction, type MarksState } from '@/lib/marks';

const mockPush = jest.fn();
const mockSetFilter = jest.fn();
const mockLibraryContext = createContext<object>({});

jest.mock('expo-media-library', () => ({ presentPermissionsPicker: jest.fn() }));
jest.mock('expo-router', () => ({ router: { push: (href: string) => mockPush(href) } }));
jest.mock('@/state/LibraryContext', () => ({
  useLibraryContext: () =>
    jest.requireActual<typeof import('react')>('react').use(mockLibraryContext),
}));

// Imported after the mocks above.
// eslint-disable-next-line import/first
import DashboardRoute from '../index';

const items: LibraryItem[] = [
  { id: 'a', kind: 'photo', creationTime: null, duration: null },
  { id: 'b', kind: 'photo', creationTime: null, duration: null },
  { id: 'c', kind: 'video', creationTime: null, duration: 12 },
  { id: 'd', kind: 'photo', creationTime: null, duration: null },
];

function renderWith(state: MarksState) {
  const value = {
    permission: { granted: true, canAskAgain: true },
    library: { status: 'ready', items },
    loaded: true,
    items,
    state,
    limited: false,
    setFilter: mockSetFilter,
  };
  return render(
    <mockLibraryContext.Provider value={value}>
      <DashboardRoute />
    </mockLibraryContext.Provider>,
  );
}

const apply = (...actions: MarksAction[]) => actions.reduce(marksReducer, initialMarksState);

describe('Dashboard', () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockSetFilter.mockReset();
  });

  it('invites the user to start when nothing is sorted', async () => {
    await renderWith(initialMarksState);
    expect(screen.getByRole('header', { name: '0% sorted' })).toBeOnTheScreen();
    expect(screen.getByText('Start sorting')).toBeOnTheScreen();
    expect(screen.queryByText(/Review and delete/)).toBeNull();
  });

  it('shows stats and opens each list', async () => {
    await renderWith(
      apply(
        { type: 'decide', id: 'a', decision: 'keep' },
        { type: 'decide', id: 'c', decision: 'delete' },
        { type: 'skip', id: 'b' },
      ),
    );

    expect(screen.getByRole('header', { name: '50% sorted' })).toBeOnTheScreen();
    expect(screen.getByText('2 / 4')).toBeOnTheScreen();
    expect(screen.getByText('2 left')).toBeOnTheScreen();
    expect(screen.getByText('2 left of 3')).toBeOnTheScreen();
    expect(screen.getByText('All 1 sorted')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Kept: 1' }));
    expect(mockPush).toHaveBeenLastCalledWith('/review?show=keep');
    await fireEvent.press(screen.getByRole('button', { name: 'Skipped: 1' }));
    expect(mockPush).toHaveBeenLastCalledWith('/review?show=skip');
    await fireEvent.press(screen.getByText('Review and delete 1 item'));
    expect(mockPush).toHaveBeenLastCalledWith('/review');
  });

  it('starts sorting with the right filter', async () => {
    await renderWith(apply({ type: 'decide', id: 'a', decision: 'keep' }));

    await fireEvent.press(screen.getByText('Continue sorting'));
    expect(mockSetFilter).toHaveBeenLastCalledWith({ kind: 'all', month: null });
    expect(mockPush).toHaveBeenLastCalledWith('/swipe');

    await fireEvent.press(screen.getByText('Videos'));
    expect(mockSetFilter).toHaveBeenLastCalledWith({ kind: 'video', month: null });
    expect(mockPush).toHaveBeenLastCalledWith('/swipe');
  });

  it('shows a fully sorted type with its choices instead of sorting it', async () => {
    await renderWith(apply({ type: 'decide', id: 'c', decision: 'delete' }));

    expect(screen.getByText('All 1 sorted')).toBeOnTheScreen();
    await fireEvent.press(screen.getByText('Videos'));
    expect(mockSetFilter).not.toHaveBeenCalled();
    expect(mockPush).toHaveBeenLastCalledWith('/review?kind=video');
  });
});
