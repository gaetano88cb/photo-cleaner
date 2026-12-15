import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { createContext } from 'react';

import { ALL_FILTER, initialMarksState, marksReducer, type LibraryItem } from '@/core';

const mockBack = jest.fn();
const mockSetFilter = jest.fn();
const mockLibraryContext = createContext<object>({});

jest.mock('expo-router', () => ({ router: { back: () => mockBack() } }));
jest.mock('@/state/LibraryContext', () => ({
  useLibraryContext: () =>
    jest.requireActual<typeof import('react')>('react').use(mockLibraryContext),
}));

// Imported after the mocks above.
// eslint-disable-next-line import/first
import FiltersScreen from '../filters';

const at = (y: number, m: number) => new Date(y, m - 1, 15, 12).getTime();

const items: LibraryItem[] = [
  { id: 'a', kind: 'photo', creationTime: at(2026, 11), duration: null },
  { id: 'b', kind: 'video', creationTime: at(2026, 11), duration: 5 },
  { id: 'c', kind: 'photo', creationTime: at(2025, 3), duration: null },
  { id: 'd', kind: 'photo', creationTime: null, duration: null },
];

async function renderScreen() {
  const value = {
    items,
    filter: ALL_FILTER,
    setFilter: mockSetFilter,
    state: marksReducer(initialMarksState, { type: 'decide', id: 'c', decision: 'keep' }),
  };
  return render(
    <mockLibraryContext.Provider value={value}>
      <FiltersScreen />
    </mockLibraryContext.Provider>,
  );
}

describe('FiltersScreen', () => {
  beforeEach(() => {
    mockBack.mockReset();
    mockSetFilter.mockReset();
  });

  it('shows each year as a calendar of months', async () => {
    await renderScreen();
    expect(screen.getByRole('header', { name: '2026' })).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: '2025' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'November 2026, 2 left of 2' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'March 2025, 1 sorted' })).toBeOnTheScreen();
    // Twelve tiles a year; empty months are not buttons.
    expect(screen.getAllByText('Jan')).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'All months, 3 left' })).toBeSelected();
  });

  it('applies a month and closes', async () => {
    await renderScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'November 2026, 2 left of 2' }));
    expect(mockSetFilter).toHaveBeenLastCalledWith({ kind: 'all', month: '2026-11' });
    expect(mockBack).toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('button', { name: 'No date, 1 left of 1' }));
    expect(mockSetFilter).toHaveBeenLastCalledWith({ kind: 'all', month: 'unknown' });
  });

  it('switches the media type without closing', async () => {
    await renderScreen();
    await fireEvent.press(screen.getByText('Videos'));
    expect(mockSetFilter).toHaveBeenLastCalledWith({ kind: 'video', month: null });
    expect(mockBack).not.toHaveBeenCalled();
  });
});
