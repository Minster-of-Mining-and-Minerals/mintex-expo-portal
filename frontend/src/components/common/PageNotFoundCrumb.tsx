"use client";

import { useEffect } from "react";
import { useBreadcrumbTitle } from "@/providers/BreadcrumbProvider";

/** Rendered by the admin 404 screen: the header breadcrumb says "Page not found" while it is shown. */
export function PageNotFoundCrumb() {
  const { setPageNotFound } = useBreadcrumbTitle();
  useEffect(() => {
    setPageNotFound(true);
    return () => setPageNotFound(false);
  }, [setPageNotFound]);
  return null;
}
