import { Asset, AssetField, MediaType, Query, type AssetMetadata } from 'expo-media-library';

export type LibraryItem = Pick<AssetMetadata, 'id' | 'width' | 'height' | 'creationTime'>;

/** Loads metadata for every photo in the library, newest first. */
export async function loadPhotos(): Promise<LibraryItem[]> {
  const items = await new Query()
    .eq(AssetField.MEDIA_TYPE, MediaType.IMAGE)
    .orderBy({ key: AssetField.CREATION_TIME, ascending: false })
    .exeForMetadata();
  return items.map(({ id, width, height, creationTime }) => ({ id, width, height, creationTime }));
}

/** Resolves a displayable URI for a photo. May download it from iCloud first. */
export function getPhotoUri(id: string): Promise<string> {
  return new Asset(id).getUri();
}
