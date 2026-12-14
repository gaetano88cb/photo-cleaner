import { createMarksRepository } from '@/core';

import { asyncStorageStore } from './asyncStorageStore';
import { expoPhotoLibrary } from './expoPhotoLibrary';

/**
 * The iPhone app's wiring: the core's ports, implemented with Expo and React Native modules.
 * A Mac app would provide its own versions of these two objects and reuse everything in `core`.
 */
export const photoLibrary = expoPhotoLibrary;
export const marksRepository = createMarksRepository(asyncStorageStore);

export {
  clearImageDiskCache,
  getMediaUri,
  LIBRARY_IMAGE_CACHE,
  thumbnailSource,
} from './expoPhotoLibrary';
