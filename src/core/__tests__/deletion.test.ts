import { describe, expect, it } from '@jest/globals';

import { deleteAndVerify, isDeleteCancelled } from '../index';
import { memoryLibrary, photo } from '../testing/fakes';

describe('deleteAndVerify', () => {
  it('reports every item as deleted when the library removes them all', async () => {
    const library = memoryLibrary([photo('a'), photo('b'), photo('c')]);

    await expect(deleteAndVerify(library, ['a', 'b'])).resolves.toEqual({
      deleted: ['a', 'b'],
      remaining: [],
    });
    expect(library.items.map((item) => item.id)).toEqual(['c']);
  });

  it('reports items the library kept even though the request succeeded', async () => {
    const library = memoryLibrary([photo('a'), photo('b')], { undeletable: ['b'] });

    await expect(deleteAndVerify(library, ['a', 'b'])).resolves.toEqual({
      deleted: ['a'],
      remaining: ['b'],
    });
  });

  it('rejects when the user cancels, and deletes nothing', async () => {
    const library = memoryLibrary([photo('a')], { cancel: true });

    await expect(deleteAndVerify(library, ['a'])).rejects.toThrow('cancelled');
    expect(library.items).toHaveLength(1);
  });
});

describe('isDeleteCancelled', () => {
  it.each([
    'The operation was cancelled (PHPhotosErrorDomain 3072)',
    'User denied the request',
    'Error 3072',
  ])('treats "%s" as the user saying no', (message) => {
    expect(isDeleteCancelled(new Error(message))).toBe(true);
  });

  it('treats other failures as real errors', () => {
    expect(isDeleteCancelled(new Error('Photos is not available'))).toBe(false);
    expect(isDeleteCancelled('disk full')).toBe(false);
  });
});
