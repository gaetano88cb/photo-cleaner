import { Image, type ImageProps } from 'expo-image';
import {
  Asset,
  AssetField,
  MediaSubtype,
  MediaType,
  Query,
  type AssetMetadata,
} from 'expo-media-library';

import type { LibraryItem, MediaKind, PhotoLibrary } from '@/core';

/** Turns `expo-media-library` metadata into the core's platform-free item. */
export function toLibraryItem(meta: AssetMetadata): LibraryItem {
  const kind: MediaKind =
    meta.mediaType === MediaType.VIDEO
      ? 'video'
      : meta.mediaSubtypes?.includes(MediaSubtype.SCREENSHOT)
        ? 'screenshot'
        : 'photo';
  return { id: meta.id, kind, creationTime: meta.creationTime, duration: meta.duration };
}

/** The iPhone's photo library, through `expo-media-library`. */
export const expoPhotoLibrary: PhotoLibrary = {
  /** Reads metadata only (ids, dates, types), without touching any file. */
  async loadItems() {
    const items = await new Query()
      .within(AssetField.MEDIA_TYPE, [MediaType.IMAGE, MediaType.VIDEO])
      .orderBy({ key: AssetField.CREATION_TIME, ascending: false })
      .exeForMetadata();
    return items.map(toLibraryItem);
  },

  /** iOS shows its own confirmation, and the items go to Recently Deleted. */
  async requestDelete(ids) {
    await Asset.delete(ids.map((id) => new Asset(id)));
  },

  /** A fresh `Asset` avoids a cached lookup. */
  async exists(id) {
    try {
      await new Asset(id).getMediaType();
      return true;
    } catch {
      return false;
    }
  },
};

/*
 * Display helpers. These are about drawing items on screen with `expo-image` and `expo-video`,
 * so they belong to this app's platform layer, not to the core.
 */

/**
 * An image source for any photo or video in the library. Asset ids from `expo-media-library`
 * are already `ph://` URLs, which `expo-image` loads straight from Photos at the size they are
 * displayed, with a poster frame for videos.
 */
export function thumbnailSource(id: string) {
  return { uri: id.startsWith('ph://') ? id : `ph://${id}` };
}

/**
 * Cache policy for library images. Photos already keeps every image on the device, so a disk
 * cache only stores a second, re-encoded copy of each one in the app's own storage. With the
 * default (`disk`) that grew by more than a megabyte for every photo swiped, and was never cleaned
 * up. Memory is enough to keep scrolling and swiping smooth.
 */
export const LIBRARY_IMAGE_CACHE: ImageProps['cachePolicy'] = 'memory';

/**
 * Deletes the image disk cache. Earlier versions of the app filled it with a copy of every photo
 * shown, and nothing in the app needs it now, so this frees that space on every launch.
 */
export async function clearImageDiskCache(): Promise<void> {
  try {
    await Image.clearDiskCache();
  } catch (error: unknown) {
    console.warn('Could not clear the image cache', error);
  }
}

/** Resolves a playable file URI for a video. May download it from iCloud first. */
export function getMediaUri(id: string): Promise<string> {
  return new Asset(id).getUri();
}
