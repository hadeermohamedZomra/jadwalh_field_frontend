"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useDebouncedValue } from "@/app/hooks/useDebouncedValue";

const SEARCH_PARAM_SEARCH = "search";
const SEARCH_DEBOUNCE_MS = 400;

export function useListPageSearch(listHref: string) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const searchParamsRef = useRef(searchParams);
  searchParamsRef.current = searchParams;

  const initialSearch = searchParams.get(SEARCH_PARAM_SEARCH) ?? "";
  const [localSearch, setLocalSearch] = useState(initialSearch);
  const debouncedSearch = useDebouncedValue(
    localSearch.trim(),
    SEARCH_DEBOUNCE_MS,
  );

  const debouncedSearchRef = useRef(debouncedSearch);
  debouncedSearchRef.current = debouncedSearch;

  const replaceSearchInUrl = useCallback(
    (search: string) => {
      const currentParams = searchParamsRef.current;
      const p = new URLSearchParams(currentParams.toString());
      if (search) p.set(SEARCH_PARAM_SEARCH, search);
      else p.delete(SEARCH_PARAM_SEARCH);
      const next = p.toString();
      const current = currentParams.toString();
      if (next === current) return;
      router.replace(
        next ? `${listHref}?${next}` : listHref,
        { scroll: false },
      );
    },
    [router, listHref],
  );

  useEffect(() => {
    replaceSearchInUrl(debouncedSearch);
  }, [debouncedSearch, replaceSearchInUrl]);

  useEffect(() => {
    function onPopState() {
      const q =
        new URLSearchParams(window.location.search).get(SEARCH_PARAM_SEARCH) ??
        "";
      setLocalSearch(q);
    }
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const handleSearchChange = useCallback((value: string) => {
    setLocalSearch(value);
  }, []);

  const clearSearch = useCallback(() => {
    setLocalSearch("");
  }, []);

  const applyDebouncedSearchToParams = useCallback((p: URLSearchParams) => {
    const search = debouncedSearchRef.current;
    if (search) p.set(SEARCH_PARAM_SEARCH, search);
    else p.delete(SEARCH_PARAM_SEARCH);
  }, []);

  return {
    localSearch,
    debouncedSearch,
    searchParams,
    handleSearchChange,
    clearSearch,
    applyDebouncedSearchToParams,
  };
}
