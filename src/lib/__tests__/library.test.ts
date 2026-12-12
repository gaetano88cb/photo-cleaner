import { describe, expect, it } from '@jest/globals';
import { MediaSubtype, MediaType, type AssetMetadata } from 'expo-media-library';

import { thumbnailSource, toLibraryItem } from '../library';

const meta = (overrides: Partial<AssetMetadata>): AssetMetadata => ({
  id: 'id',
  filename: 'IMG_0001.HEIC',
  mediaType: MediaType.IMAGE,
  width: 100,
  height: 100,
  duration: null,
  creationTime: 1_700_000_000_000,
  modificationTime: null,
  isFavorite: false,
  ...overrides,
});

describe('toLibraryItem', () => {
  it('maps a regular image to a photo', () => {
    expect(toLibraryItem(meta({})).kind).toBe('photo');
  });

  it('detects screenshots by subtype', () => {
    expect(toLibraryItem(meta({ mediaSubtypes: [MediaSubtype.SCREENSHOT] })).kind).toBe(
      'screenshot',
    );
  });

  it('maps videos and keeps their duration', () => {
    expect(toLibraryItem(meta({ mediaType: MediaType.VIDEO, duration: 12.5 }))).toEqual({
      id: 'id',
      kind: 'video',
      creationTime: 1_700_000_000_000,
      duration: 12.5,
    });
  });
});

describe('thumbnailSource', () => {
  it('uses expo-media-library ids as they are', () => {
    expect(thumbnailSource('ph://ABC-123/L0/001')).toEqual({ uri: 'ph://ABC-123/L0/001' });
  });

  it('adds the ph scheme to a bare local identifier', () => {
    expect(thumbnailSource('ABC-123/L0/001')).toEqual({ uri: 'ph://ABC-123/L0/001' });
  });
});
