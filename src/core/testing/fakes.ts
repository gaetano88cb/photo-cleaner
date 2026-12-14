/** In-memory implementations of the core's ports, for tests of the core and of any app using it. */
import type { KeyValueStore, LibraryItem, PhotoLibrary } from '../index';

/** An in-memory key-value store. */
export function memoryStore(initial: Record<string, string> = {}): KeyValueStore & {
  data: Map<string, string>;
} {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: async (key) => data.get(key) ?? null,
    setItem: async (key, value) => {
      data.set(key, value);
    },
  };
}

/**
 * An in-memory photo library. Ids in `undeletable` survive a delete request, like items Photos
 * refuses to remove. With `cancel`, a delete request rejects the way iOS does when the user
 * taps "Don't Allow".
 */
export function memoryLibrary(
  items: LibraryItem[],
  options: { undeletable?: string[]; cancel?: boolean } = {},
): PhotoLibrary & { items: LibraryItem[] } {
  const library = {
    items: [...items],
    loadItems: async () => [...library.items],
    requestDelete: async (ids: readonly string[]) => {
      if (options.cancel) throw new Error('The operation was cancelled (PHPhotosErrorDomain 3072)');
      const gone = new Set(ids.filter((id) => !options.undeletable?.includes(id)));
      library.items = library.items.filter((item) => !gone.has(item.id));
    },
    exists: async (id: string) => library.items.some((item) => item.id === id),
  };
  return library;
}

export const photo = (id: string): LibraryItem => ({
  id,
  kind: 'photo',
  creationTime: null,
  duration: null,
});
