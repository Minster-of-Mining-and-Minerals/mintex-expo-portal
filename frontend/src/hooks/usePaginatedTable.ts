"use client";

import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { useRouter, usePathname } from "@/i18n/navigation";

function buildQueryString(params: URLSearchParams) {
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export function usePaginatedTable(extraResetKeys: string[] = []) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const searchQuery = searchParams.get("search") || "";
  const pageFromUrl = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
  const limitFromUrl = Math.max(
    1,
    parseInt(searchParams.get("limit") || "10", 10)
  );

  const [pageIndex, setPageIndex] = useState(pageFromUrl - 1);
  const [pageSize, setPageSize] = useState(limitFromUrl);

  useEffect(() => {
    setPageIndex(pageFromUrl - 1);
  }, [pageFromUrl]);

  useEffect(() => {
    setPageSize(limitFromUrl);
  }, [limitFromUrl]);

  const resetKey = useMemo(
    () => [searchQuery, ...extraResetKeys].join("|"),
    [searchQuery, extraResetKeys]
  );
  const prevResetKey = useRef(resetKey);

  useEffect(() => {
    if (prevResetKey.current === resetKey) return;
    prevResetKey.current = resetKey;
    setPageIndex(0);

    const params = new URLSearchParams(searchParams.toString());
    if (params.get("page") === "1") return;

    params.set("page", "1");
    const nextUrl = `${pathname}${buildQueryString(params)}`;
    router.replace(nextUrl);
  }, [resetKey, pathname, router]);

  const updateUrlPagination = useCallback(
    (index: number, size: number) => {
      const params = new URLSearchParams(searchParams.toString());
      const nextPage = String(index + 1);
      const nextLimit = String(size);
      if (params.get("page") === nextPage && params.get("limit") === nextLimit) {
        return;
      }
      params.set("page", nextPage);
      params.set("limit", nextLimit);
      router.replace(`${pathname}${buildQueryString(params)}`);
    },
    [pathname, router, searchParams]
  );

  const handlePagination = useCallback(
    (index: number, size: number) => {
      setPageIndex(index);
      setPageSize(size);
      updateUrlPagination(index, size);
    },
    [updateUrlPagination]
  );

  const queryParams = useMemo(
    () => ({
      page: pageIndex + 1,
      limit: pageSize,
      search: searchQuery || undefined,
    }),
    [pageIndex, pageSize, searchQuery]
  );

  return {
    searchQuery,
    pageIndex,
    pageSize,
    handlePagination,
    queryParams,
  };
}
