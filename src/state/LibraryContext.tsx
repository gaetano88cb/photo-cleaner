import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

import { useLibrary } from '@/hooks/useLibrary';
import { useMarks } from '@/hooks/useMarks';
import { ALL_FILTER, type Filter } from '@/lib/filters';
import type { LibraryItem } from '@/lib/library';

type LibraryContextValue = ReturnType<typeof useLibrary> &
  ReturnType<typeof useMarks> & {
    /** Every photo and video, or an empty list until the library is loaded. */
    items: LibraryItem[];
    filter: Filter;
    setFilter: (filter: Filter) => void;
    /** Clears marks for deleted items and reloads the library. */
    afterDelete: (ids: readonly string[]) => void;
  };

const LibraryContext = createContext<LibraryContextValue | null>(null);

/** Shares the photo library, the user's marks and the active filter across screens. */
export function LibraryProvider({ children }: { children: ReactNode }) {
  const library = useLibrary();
  const marks = useMarks();
  const [filter, setFilter] = useState<Filter>(ALL_FILTER);
  const { reload } = library;
  const { forget } = marks;

  const items = useMemo(
    () => (library.library.status === 'ready' ? library.library.items : []),
    [library.library],
  );

  const afterDelete = useCallback(
    (ids: readonly string[]) => {
      forget(ids);
      reload();
    },
    [forget, reload],
  );

  const value = useMemo(
    () => ({ ...library, ...marks, items, filter, setFilter, afterDelete }),
    [library, marks, items, filter, afterDelete],
  );

  return <LibraryContext value={value}>{children}</LibraryContext>;
}

export function useLibraryContext(): LibraryContextValue {
  const value = useContext(LibraryContext);
  if (!value) throw new Error('useLibraryContext must be used inside LibraryProvider');
  return value;
}
