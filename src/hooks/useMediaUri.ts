import { useEffect, useState } from 'react';

import { getMediaUri } from '@/lib/library';

/** Resolves the file URI for a library item, or null while it loads. */
export function useMediaUri(id: string | undefined) {
  const [uri, setUri] = useState<{ id: string; uri: string } | null>(null);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    getMediaUri(id)
      .then((value) => {
        if (!cancelled) setUri({ id, uri: value });
      })
      .catch((error: unknown) => console.warn(`Could not load item ${id}`, error));
    return () => {
      cancelled = true;
    };
  }, [id]);

  return uri && uri.id === id ? uri.uri : null;
}
