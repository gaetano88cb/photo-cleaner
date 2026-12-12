import { useEffect, useState } from 'react';

import { getPhotoUri } from '@/lib/library';

/** Resolves the file URI for a photo id, or null while it loads. */
export function usePhotoUri(id: string | undefined) {
  const [uri, setUri] = useState<{ id: string; uri: string } | null>(null);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    getPhotoUri(id)
      .then((value) => {
        if (!cancelled) setUri({ id, uri: value });
      })
      .catch((error: unknown) => console.warn(`Could not load photo ${id}`, error));
    return () => {
      cancelled = true;
    };
  }, [id]);

  return uri && uri.id === id ? uri.uri : null;
}
