/**
 * The app's core: every rule about sorting a photo library, in plain TypeScript.
 *
 * Nothing here imports React, React Native, Expo or a storage library (a lint rule enforces it),
 * so the same code can back the iPhone app, a future Mac app, or a command-line tool. Platform
 * access goes through the interfaces in `ports.ts`. It has no UI text either: it returns data and
 * keys (a media kind, a month key), and the app turns them into words in the user's language
 * (`src/i18n`). Import from `@/core`, not from its files.
 */
export type { LibraryItem, MediaKind } from './media';
export type { KeyValueStore, PhotoLibrary } from './ports';
export {
  countMarks,
  HISTORY_LIMIT,
  idsMarkedForDeletion,
  initialMarksState,
  marksReducer,
  parseMarksState,
  queueIds,
  recentChoices,
  type RecentChoice,
  type Decision,
  type MarkCounts,
  type MarksAction,
  type MarksState,
  type SwipeAction,
} from './marks';
export {
  ALL_FILTER,
  applyFilter,
  countByKind,
  formatDuration,
  groupByMonth,
  matchesFilter,
  monthKey,
  MONTH_PREVIEW_SIZE,
  parseMonthKey,
  parseMediaKind,
  parseMonthParam,
  summarizeMonths,
  type Filter,
  type KindFilter,
  type MonthGroup,
  type MonthSummary,
} from './filters';
export {
  idsInGroup,
  parseMarkedGroup,
  summarizeLibrary,
  type KindStats,
  type LibraryStats,
  type MarkedGroup,
} from './stats';
export { createMarksRepository, MARKS_STORAGE_KEY, type MarksRepository } from './marksRepository';
export { deleteAndVerify, isDeleteCancelled, type DeleteResult } from './deletion';
