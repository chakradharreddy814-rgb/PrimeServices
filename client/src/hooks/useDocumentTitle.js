import { useEffect } from 'react';

const SUFFIX = 'PrimeServices';

// Every page sets its own title so tabs, history and bookmarks stay readable.
export default function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · ${SUFFIX}` : SUFFIX;
  }, [title]);
}
