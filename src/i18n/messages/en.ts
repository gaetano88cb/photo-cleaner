import type { Tree } from '../types';

/**
 * English, the source language and the fallback. Every other language copies this shape (the
 * type checker enforces it). `{name}` is a placeholder; an object with `one` / `other` is a
 * plural, picked by `count` with the language's plural rules.
 */
export const en = {
  appName: 'Photo Cleaner',
  screens: {
    sort: 'Sort',
    filter: 'Filter',
    review: 'Review',
  },
  kinds: {
    all: 'Everything',
    photo: 'Photos',
    video: 'Videos',
    screenshot: 'Screenshots',
  },
  permission: {
    title: 'Clean up your camera roll, one photo at a time',
    points: {
      swipe: {
        title: 'Swipe to decide',
        body: 'Right to keep, left to delete, up to skip.',
      },
      private: {
        title: 'Everything stays on your phone',
        body: 'No photo is uploaded anywhere.',
      },
      confirm: {
        title: 'Nothing is deleted until you confirm',
        body: 'You review everything first, and Photos keeps deleted items for 30 days.',
      },
    },
    allow: 'Allow access to photos',
    openSettings: 'Open Settings',
    denied: 'Photo access is off. Turn it on in Settings, under Photo Cleaner.',
  },
  library: {
    loading: 'Reading your library…',
    loadFailed: 'Could not read your photos.',
    tryAgain: 'Try again',
    limited: 'You gave access to some items only. Choose more',
  },
  dashboard: {
    percentSorted: '{percent}% sorted',
    allSorted: 'All sorted 🎉',
    allSortedBody: 'Every photo and video has a choice. New ones show up here.',
    start: 'Start sorting',
    continue: 'Continue sorting',
    left: { one: '{count} left', other: '{count} left' },
    progressTitle: '{percent}% done',
    progressDetail: '{sorted} of {total}',
    chips: {
      keep: { one: '{count} kept', other: '{count} kept' },
      skip: { one: '{count} skipped', other: '{count} skipped' },
    },
    chipLabel: { keep: 'Kept: {count}', skip: 'Skipped: {count}' },
    sortOnly: 'Sort only',
    kindHintSorted: 'Shows your choices for this type',
    kindHintSort: 'Sorts this type only',
    toDelete: { one: '{count} to delete', other: '{count} to delete' },
    notDeletedYet: 'Nothing is deleted yet',
    more: '+{count}',
    reviewAndDelete: 'Review and delete',
    months: 'One month at a time',
    monthDone: 'Done',
    monthHintSorted: 'Shows your choices for this month',
    monthHintSort: 'Sorts this month only',
    showAllMonths: { one: 'Show {count} more month', other: 'Show {count} more months' },
    showFewerMonths: 'Show fewer months',
  },
  filters: {
    leftShort: '{count} left',
    allMonthsDetail: { one: '{count} left', other: '{count} left' },
    monthTile: '{month}, {detail}',
    allMonths: 'All months',
    noDate: 'No date',
    everything: 'All photos and videos',
    monthAllSorted: { one: '{count} sorted', other: 'All {count} sorted' },
    monthLeft: '{left} left of {total}',
  },
  swipe: {
    review: 'Review',
    reviewCount: 'Review ({count})',
    progress: '{sorted} of {total} sorted',
    keepCount: '{count} keep',
    deleteCount: '{count} delete',
    skipCount: '{count} skipped',
    nothingHere: 'Nothing here',
    noMatch: 'No photos or videos match this filter.',
    allSorted: 'All sorted 🎉',
    markedForDeletion: {
      one: '{count} item is marked for deletion.',
      other: '{count} items are marked for deletion.',
    },
    reviewAndDelete: 'Review and delete',
  },
  actions: {
    keep: 'Keep',
    delete: 'Delete',
    skip: 'Skip',
    undo: 'Undo',
  },
  media: {
    screenshot: 'Screenshot',
  },
  review: {
    delete: {
      title: 'Review',
      hint: 'Tap an item to keep it. Tap again to mark it for deletion.',
      emptyTitle: 'Nothing to delete',
      empty: "Swipe left on photos you don't want, then come back here.",
    },
    keep: {
      title: 'Kept',
      hint: 'Tap an item to mark it for deletion. Tap again to keep it.',
      emptyTitle: 'Nothing kept yet',
      empty: 'Swipe right on photos you want to keep.',
    },
    skip: {
      title: 'Skipped',
      hint: 'Tap an item to mark it for deletion. Tap again to keep it.',
      emptyTitle: 'Nothing skipped',
      empty: 'Swipe up on a photo to decide about it later.',
    },
    kindHint: 'Tap an item to switch between keep and delete.',
    kindEmptyTitle: { photo: 'No photos', video: 'No videos', screenshot: 'No screenshots' },
    kindEmpty: {
      photo: 'There are no photos in your library.',
      video: 'There are no videos in your library.',
      screenshot: 'There are no screenshots in your library.',
    },
    monthEmptyTitle: 'Nothing from this month',
    monthEmpty: 'There are no photos or videos from this month any more.',
    toDeleteTitle: { one: '{count} to delete', other: '{count} to delete' },
    itemCount: { one: '{count} item', other: '{count} items' },
    inMonths: { one: 'From {count} month.', other: 'From {count} months.' },
    keepMonth: 'Keep month',
    deleteMonth: 'Delete month',
    keepMonthLabel: 'Keep every item from {month}',
    deleteMonthLabel: 'Mark every item from {month} for deletion',
    deleteButton: { one: 'Delete {count} item', other: 'Delete {count} items' },
    recentlyDeleted: 'Deleted items stay in Recently Deleted for 30 days.',
    notAllDeleted: {
      one: '{count} of {total} items was not deleted by Photos. It is still marked, so you can try again.',
      other:
        '{count} of {total} items were not deleted by Photos. They are still marked, so you can try again.',
    },
    markedSummary: '{count} marked for deletion · Review',
    badge: {
      delete: 'Marked for deletion. Tap to keep',
      keep: 'Kept. Tap to delete',
      skip: 'Skipped. Tap to delete',
    },
  },
} as const satisfies Tree;
