import { Image, type ImageProps } from 'expo-image';
import {
  Asset,
  AssetField,
  MediaSubtype,
  MediaType,
  Query,
  type AssetMetadata,
} from 'expo-media-library';

export type MediaKind = 'photo' | 'video' | 'screenshot';

export type LibraryItem = {
  id: string;
  kind: MediaKind;
  /** Milliseconds since epoch, or null when the library doesn't know. */
  creationTime: number | null;
  /** Seconds, for videos. */
  duration: number | null;
};

export function toLibraryItem(meta: AssetMetadata): LibraryItem {
  const kind: MediaKind =
    meta.mediaType === MediaType.VIDEO
      ? 'video'
      : meta.mediaSubtypes?.includes(MediaSubtype.SCREENSHOT)
        ? 'screenshot'
        : 'photo';
  return { id: meta.id, kind, creationTime: meta.creationTime, duration: meta.duration };
}

/** Loads metadata for every photo and video in the library, newest first. */
export async function loadLibrary(): Promise<LibraryItem[]> {
  const items = await new Query()
    .within(AssetField.MEDIA_TYPE, [MediaType.IMAGE, MediaType.VIDEO])
    .orderBy({ key: AssetField.CREATION_TIME, ascending: false })
    .exeForMetadata();
  return items.map(toLibraryItem);
}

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

export type DeleteResult = {
  /** Ids that are no longer in the library. */
  deleted: string[];
  /** Ids that are still in the library after the delete call. */
  remaining: string[];
};

/** Whether an asset is still in the library. A fresh `Asset` avoids a cached lookup. */
async function exists(id: string): Promise<boolean> {
  try {
    await new Asset(id).getMediaType();
    return true;
  } catch {
    return false;
  }
}

/**
 * Deletes assets from the library. iOS shows its own confirmation, and the items go to
 * Recently Deleted. Rejects if the user cancels.
 *
 * Photos can resolve the request without removing every item (for example items it can't
 * delete, such as some shared ones), so this checks afterwards which ones are really gone.
 */
export async function deleteAssets(ids: readonly string[]): Promise<DeleteResult> {
  await Asset.delete(ids.map((id) => new Asset(id)));
  const stillThere = await Promise.all(ids.map(exists));
  return {
    deleted: ids.filter((_, i) => !stillThere[i]),
    remaining: ids.filter((_, i) => stillThere[i]),
  };
}
