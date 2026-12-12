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

/** Resolves a playable file URI for a video. May download it from iCloud first. */
export function getMediaUri(id: string): Promise<string> {
  return new Asset(id).getUri();
}

/**
 * Deletes assets from the library. iOS shows its own confirmation, and the items go to
 * Recently Deleted. Rejects if the user cancels.
 */
export function deleteAssets(ids: readonly string[]): Promise<void> {
  return Asset.delete(ids.map((id) => new Asset(id)));
}
