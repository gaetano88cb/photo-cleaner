/** The kinds of item the app sorts. Screenshots are photos the library tags as screenshots. */
export type MediaKind = 'photo' | 'video' | 'screenshot';

/** One photo or video, as the core sees it: no files, no platform objects, only metadata. */
export type LibraryItem = {
  id: string;
  kind: MediaKind;
  /** Milliseconds since epoch, or null when the library doesn't know. */
  creationTime: number | null;
  /** Seconds, for videos. */
  duration: number | null;
};
