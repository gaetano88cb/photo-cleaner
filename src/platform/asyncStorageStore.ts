import AsyncStorage from '@react-native-async-storage/async-storage';

import type { KeyValueStore } from '@/core';

/** The core's key-value store, backed by AsyncStorage. */
export const asyncStorageStore: KeyValueStore = {
  getItem: (key) => AsyncStorage.getItem(key),
  setItem: (key, value) => AsyncStorage.setItem(key, value),
};
