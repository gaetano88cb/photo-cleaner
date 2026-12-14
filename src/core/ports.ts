import type { LibraryItem } from './media';

/**
 * Ports: what the core needs from the platform, written as interfaces. The core never imports
 * Expo, React Native or a storage library. Each app (the iPhone app today, a Mac app later)
 * passes in its own implementation, and tests pass in-memory fakes.
 */

/** Read and delete access to the user's photo library. */
export interface PhotoLibrary {
  /** Metadata for every photo and video, newest first. */
  loadItems(): Promise<LibraryItem[]>;
  /**
   * Asks the system to delete items. It may show its own confirmation, and rejects if the user
   * cancels. Resolving does not promise every item is gone: check with `exists`.
   */
  requestDelete(ids: readonly string[]): Promise<void>;
  /** Whether an item is still in the library. */
  exists(id: string): Promise<boolean>;
}

/** A minimal string key-value store, such as AsyncStorage or UserDefaults. */
export interface KeyValueStore {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}
