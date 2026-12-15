import { usePermissions } from 'expo-media-library';
import { useCallback, useEffect, useMemo, useState } from 'react';

import type { LibraryItem } from '@/core';
import { photoLibrary } from '@/platform';

type LibraryState =
  | { status: 'loading' }
  | { status: 'ready'; items: LibraryItem[] }
  /** `message` is the system's own error text, or null to show the app's generic one. */
  | { status: 'error'; message: string | null };

function toErrorState(error: unknown): LibraryState {
  return {
    status: 'error',
    message: error instanceof Error ? error.message : null,
  };
}

/** Asks for photo library access and loads the list of photos and videos. */
export function useLibrary() {
  const [permission, requestPermission] = usePermissions({
    granularPermissions: ['photo', 'video'],
  });
  const [library, setLibrary] = useState<LibraryState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const granted = permission?.granted ?? false;

  useEffect(() => {
    if (!granted) return;
    let cancelled = false;
    photoLibrary
      .loadItems()
      .then((items) => {
        if (!cancelled) setLibrary({ status: 'ready', items });
      })
      .catch((error: unknown) => {
        if (!cancelled) setLibrary(toErrorState(error));
      });
    return () => {
      cancelled = true;
    };
  }, [granted, attempt]);

  const reload = useCallback(() => {
    setLibrary({ status: 'loading' });
    setAttempt((n) => n + 1);
  }, []);

  return useMemo(
    () => ({
      permission,
      requestPermission,
      limited: permission?.accessPrivileges === 'limited',
      library,
      reload,
    }),
    [permission, requestPermission, library, reload],
  );
}
