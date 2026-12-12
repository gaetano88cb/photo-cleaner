import { usePermissions } from 'expo-media-library';
import { useCallback, useEffect, useState } from 'react';

import { loadPhotos, type LibraryItem } from '@/lib/library';

type LibraryState =
  | { status: 'loading' }
  | { status: 'ready'; items: LibraryItem[] }
  | { status: 'error'; message: string };

function toErrorState(error: unknown): LibraryState {
  return {
    status: 'error',
    message: error instanceof Error ? error.message : 'Could not read your photos.',
  };
}

/** Asks for photo library access and loads the list of photos. */
export function usePhotoLibrary() {
  const [permission, requestPermission] = usePermissions({ granularPermissions: ['photo'] });
  const [library, setLibrary] = useState<LibraryState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const granted = permission?.granted ?? false;

  useEffect(() => {
    if (!granted) return;
    let cancelled = false;
    loadPhotos()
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

  return {
    permission,
    requestPermission,
    limited: permission?.accessPrivileges === 'limited',
    library,
    reload,
  };
}
