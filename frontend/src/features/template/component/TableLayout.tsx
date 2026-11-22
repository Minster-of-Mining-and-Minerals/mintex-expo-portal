import React, { useCallback } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { PageLayoutProps } from "@/types/tableLayout";
import { FilterPopover } from "./FilterDrawer";
import { useSearchParams, useRouter } from "next/navigation";

export const TableLayout: React.FC<PageLayoutProps> = ({
  title,
  description,
  actions = [],
  filters = [],
  children,
  filterColumnsPerRow = 1,
}) => {
  // Get URL state for search
  const searchParams = useSearchParams();
  const router = useRouter();

  const searchQuery = searchParams.get("search") || "";

  const handleSearchChange = useCallback(
    (value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      params.set("search", value);
      params.set("page", "1"); // reset page
      router.push(`${window.location.pathname}?${params.toString()}`);
    },
    [searchParams, router]
  );

  return (
    <div className="w-full rounded-xl border border-border bg-card p-3 text-card-foreground sm:p-4">
      <div className="w-full space-y-4">
        {/* Page Header - Single Line Layout */}
        <div className="flex w-full flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          {/* Left side - Title and Description */}
          <div className="min-w-0">
            {title && (
              <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">{title}</h1>
            )}
            {description && (
              <p className="mt-1 text-sm text-slate-600">{description}</p>
            )}
          </div>

          {/* Right side - Search, Filters, and Actions in one line */}
          <div className="flex w-full flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center lg:w-auto lg:shrink-0 lg:justify-end">
            {/* Search */}
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
              <Input
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                aria-label="Search"
                className="w-full pl-9"
              />
            </div>

            {/* Filters */}
            {filters.length > 0 && (
              <FilterPopover
                filters={filters}
                columnsPerRow={filterColumnsPerRow}
              />
            )}

            {actions.map((action, index) => (
              <Button
                key={index}
                variant={action.variant || "default"}
                size={action.size || "default"}
                onClick={action.onClick}
                disabled={action.disabled}
                loading={action.loading}
                className="w-full sm:w-auto"
              >
                {!action.loading && action.icon && (
                  <span className="inline-flex h-4 w-4 items-center justify-center">{action.icon}</span>
                )}
                <span>{action.label}</span>
              </Button>
            ))}
          </div>
        </div>

        {/* Main Content */}
        <div className="w-full">{children}</div>
      </div>
    </div>
  );
};
