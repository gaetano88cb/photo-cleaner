import type { PhotoLibrary } from './ports';

export type DeleteResult = {
  /** Ids that are no longer in the library. */
  deleted: string[];
  /** Ids that are still in the library after the delete call. */
  remaining: string[];
};

/**
 * Deletes items and reports which ones are really gone. Photos can resolve a delete request
 * without removing every item (for example some shared ones), so each id is checked afterwards.
 * Rejects, like the library, when the user cancels.
 */
export async function deleteAndVerify(
  library: Pick<PhotoLibrary, 'requestDelete' | 'exists'>,
  ids: readonly string[],
): Promise<DeleteResult> {
  await library.requestDelete(ids);
  const stillThere = await Promise.all(ids.map((id) => library.exists(id)));
  return {
    deleted: ids.filter((_, i) => !stillThere[i]),
    remaining: ids.filter((_, i) => stillThere[i]),
  };
}

/**
 * Whether a delete failed because the user said no in the system's confirmation (iOS reports
 * "Don't Allow" as a cancelled or denied request, PHPhotosError 3072). That needs no message.
 */
export function isDeleteCancelled(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return /cancel|denied|3072/i.test(message);
}
