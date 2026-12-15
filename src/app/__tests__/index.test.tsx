import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { createContext } from 'react';

import {
  initialMarksState,
  marksReducer,
  type LibraryItem,
  type MarksAction,
  type MarksState,
} from '@/core';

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

const at = (y: number, m: number) => new Date(y, m - 1, 15, 12).getTime();

const items: LibraryItem[] = [
  { id: 'a', kind: 'photo', creationTime: at(2026, 11), duration: null },
  { id: 'b', kind: 'photo', creationTime: at(2026, 11), duration: null },
  { id: 'c', kind: 'video', creationTime: at(2026, 10), duration: 12 },
  { id: 'd', kind: 'photo', creationTime: at(2026, 11), duration: null },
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
    expect(screen.getByRole('button', { name: 'Start sorting' })).toBeOnTheScreen();
    expect(screen.getByText('Start sorting')).toBeOnTheScreen();
    expect(screen.getByText('4 left')).toBeOnTheScreen();
    expect(screen.queryByText('Review and delete')).toBeNull();
  });

  it('shows progress and opens each list', async () => {
    await renderWith(
      apply(
        { type: 'decide', id: 'a', decision: 'keep' },
        { type: 'decide', id: 'c', decision: 'delete' },
        { type: 'skip', id: 'b' },
      ),
    );

    expect(screen.getByRole('header', { name: '50% sorted' })).toBeOnTheScreen();
    expect(screen.getByText('2 of 4')).toBeOnTheScreen();
    expect(screen.getByText('2 left')).toBeOnTheScreen();
    expect(screen.getByText('1 to delete')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Kept: 1' }));
    expect(mockPush).toHaveBeenLastCalledWith('/review?show=keep');
    await fireEvent.press(screen.getByRole('button', { name: 'Skipped: 1' }));
    expect(mockPush).toHaveBeenLastCalledWith('/review?show=skip');
    await fireEvent.press(screen.getByText('Review and delete'));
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

    await fireEvent.press(screen.getByText('Videos'));
    expect(mockSetFilter).not.toHaveBeenCalled();
    expect(mockPush).toHaveBeenLastCalledWith('/review?kind=video');
  });

  it('lists months, newest first, and sorts one at a time', async () => {
    await renderWith(apply({ type: 'decide', id: 'c', decision: 'keep' }));

    const november = screen.getByRole('button', { name: 'November 2026, 3 left of 3' });
    expect(screen.getByRole('button', { name: 'October 2026, 1 sorted' })).toBeOnTheScreen();
    expect(screen.getByText('Done')).toBeOnTheScreen();

    await fireEvent.press(november);
    expect(mockSetFilter).toHaveBeenLastCalledWith({ kind: 'all', month: '2026-11' });
    expect(mockPush).toHaveBeenLastCalledWith('/swipe');

    await fireEvent.press(screen.getByRole('button', { name: 'October 2026, 1 sorted' }));
    expect(mockPush).toHaveBeenLastCalledWith('/review?month=2026-10');
  });

  it('opens your choices once everything is sorted', async () => {
    await renderWith(
      apply(
        ...items.map((item): MarksAction => ({ type: 'decide', id: item.id, decision: 'keep' })),
      ),
    );

    expect(
      screen.getByText('Every photo and video has a choice. New ones show up here.'),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'All sorted 🎉' }));
    expect(mockPush).toHaveBeenLastCalledWith('/review?show=keep');
  });
});
