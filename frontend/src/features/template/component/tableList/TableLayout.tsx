import React from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ActionButton, PageLayoutProps } from "@/types/tableLayout";
import { FilterPopover } from "./FilterDrawer";
import { useSearchParams } from "next/navigation";
import { useRouter, usePathname } from "@/i18n/navigation";
import {
  Select,
  SelectItem,
  SelectContent,
  SelectValue,
  SelectTrigger,
} from "@/components/ui/select";
import { usePermissions } from "@/hooks/usePermissions";

/**
 * List page card (design system §7/§8):
 * title + description on the left; one toolbar on the right (search, view, filters, buttons).
 * On phones the toolbar stacks under the title at full width.
 */
export const TableLayout: React.FC<PageLayoutProps> = ({
  title,
  description,
  actions = [],
  filters = [],
  sideActions = [],
  children,
  filterColumnsPerRow = 1,
  showToggleHierarchyNode,
  toggleHierarchyNode,
  setToggleHierarchyNode,
}) => {
  const { canAny } = usePermissions();
  // Get URL state for search
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const searchQuery = searchParams.get("search") || "";

  const [localSearch, setLocalSearch] = React.useState(searchQuery);

  React.useEffect(() => {
    setLocalSearch(searchQuery);
  }, [searchQuery]);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      const trimmed = localSearch.trim();
      if (trimmed === searchQuery) return;

      const params = new URLSearchParams(window.location.search);
      if (trimmed) {
        params.set("search", trimmed);
      } else {
        params.delete("search");
      }
      params.set("page", "1");

      const nextUrl = `${pathname}${params.toString() ? `?${params.toString()}` : ""}`;
      const currentPath =
        window.location.pathname + (window.location.search || "");
      if (nextUrl === currentPath) return;

      router.replace(nextUrl);
    }, 500);

    return () => clearTimeout(timer);
  }, [localSearch, searchQuery, router, pathname]);

  const handleSearchChange = (value: string) => {
    setLocalSearch(value);
  };

  const filteredActions = actions.filter((action) => {
    if (!action.permissions || action.permissions.length === 0) {
      return true; // no permission required
    }
    return canAny(action.permissions as any);
  });

  const renderButton = (action: ActionButton, index: number, keyPrefix: string) => (
    <Button
      key={`${keyPrefix}-${index}`}
      type="button"
      variant={action.variant || "default"}
      size={action.size || "default"}
      onClick={action.onClick}
      disabled={action.disabled}
      loading={action.loading}
      className="w-full sm:w-auto"
    >
      {!action.loading && action.icon && (
        <span className="inline-flex h-4 w-4 items-center justify-center [&>svg]:mr-0">
          {action.icon}
        </span>
      )}
      <span>{action.label}</span>
    </Button>
  );

  const hasHeading = Boolean(title && description);

  return (
    <div className="w-full rounded-xl border border-border bg-card p-3 text-card-foreground sm:p-4">
      <div className="w-full space-y-4">
        {/* Header: title left, toolbar right (stacks on phones) */}
        <div className="flex w-full flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          {hasHeading && (
            <div className="min-w-0">
              <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
                {title}
              </h1>
              <p className="mt-1 text-sm text-slate-600">{description}</p>
            </div>
          )}

          <div
            className={`flex w-full flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center ${
              hasHeading ? "lg:w-auto lg:shrink-0 lg:justify-end" : ""
            }`}
          >
            {/* Search */}
            <div className="relative w-full sm:w-64">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
                aria-hidden="true"
              />
              <Input
                placeholder="Search..."
                aria-label="Search"
                type="search"
                value={localSearch}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="w-full pl-9"
              />
            </div>

            {showToggleHierarchyNode && (
              <Select
                value={toggleHierarchyNode ? "hierarchy" : "list"}
                onValueChange={(value: string) =>
                  setToggleHierarchyNode?.(value === "hierarchy" ? true : false)
                }
              >
                <SelectTrigger className="w-full sm:w-40" aria-label="View">
                  <SelectValue placeholder="Hierarchy View" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="list">List View</SelectItem>
                  <SelectItem value="hierarchy">Hierarchy View</SelectItem>
                </SelectContent>
              </Select>
            )}

            {filters.length > 0 && (
              <FilterPopover
                filters={filters}
                columnsPerRow={filterColumnsPerRow}
              />
            )}

            {sideActions &&
              sideActions.length > 0 &&
              sideActions.map((action: ActionButton, index: number) =>
                renderButton(action, index, "side")
              )}

            {filteredActions.map((action, index) =>
              renderButton(action, index, "action")
            )}
          </div>
        </div>

        {/* Main Content */}
        <div className="w-full">{children}</div>
      </div>
    </div>
  );
};
