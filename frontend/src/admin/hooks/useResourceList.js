import { useCallback, useEffect, useRef, useState } from "react";
import { getErrorMessage } from "../../api/axiosClient";

/**
 * Small data-fetching helper for admin list screens.
 *
 * `fetcher` must be a stable reference (import the API method directly), and it
 * returns either an array or `{ items, meta }` from the paginated endpoints.
 */
export function useResourceList(fetcher, initialFilters = {}) {
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(null);
  const [filters, setFilters] = useState({ page: 1, limit: 10, ...initialFilters });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const requestId = useRef(0);

  useEffect(() => {
    const id = ++requestId.current;
    let active = true;

    setLoading(true);
    setError(null);

    Promise.resolve(fetcher(filters))
      .then((result) => {
        if (!active || id !== requestId.current) return;
        if (Array.isArray(result)) {
          setItems(result);
          setMeta(null);
        } else {
          setItems(result?.items ?? []);
          setMeta(result?.meta ?? null);
        }
      })
      .catch((requestError) => {
        if (!active || id !== requestId.current) return;
        setError(getErrorMessage(requestError, "Unable to load this data."));
        setItems([]);
        setMeta(null);
      })
      .finally(() => {
        if (active && id === requestId.current) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [fetcher, filters, reloadKey]);

  const refresh = useCallback(() => setReloadKey((key) => key + 1), []);

  const updateFilters = useCallback((patch) => {
    setFilters((previous) => {
      const next = typeof patch === "function" ? patch(previous) : patch;
      return { ...previous, ...next, page: 1 };
    });
  }, []);

  const setPage = useCallback((page) => {
    setFilters((previous) => ({ ...previous, page }));
  }, []);

  return {
    items,
    meta,
    filters,
    loading,
    error,
    refresh,
    updateFilters,
    setPage,
  };
}
