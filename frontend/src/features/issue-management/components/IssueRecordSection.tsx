"use client";

import { useState, type ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, ChevronUp, FileText } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

type SectionAccent = "purple" | "green";

const accentStyles: Record<
  SectionAccent,
  { bar: string; header: string; border: string; hover: string; btn: string; icon: string }
> = {
  purple: {
    bar: "bg-primary",
    header: "from-primary/10 to-primary/5 border-primary/20",
    border: "border-primary/25",
    hover: "hover:bg-primary/5",
    btn: "border-primary/40 text-primary hover:bg-primary/10",
    icon: "text-primary",
  },
  green: {
    bar: "bg-emerald-600",
    header: "from-emerald-50 to-emerald-50/50 border-emerald-200 dark:from-emerald-950/30 dark:to-emerald-950/20 dark:border-emerald-800",
    border: "border-emerald-200/80 dark:border-emerald-800",
    hover: "hover:bg-emerald-50/80 dark:hover:bg-emerald-950/20",
    btn: "border-emerald-700 text-emerald-800 hover:bg-emerald-50 dark:text-emerald-400 dark:border-emerald-600",
    icon: "text-emerald-700 dark:text-emerald-400",
  },
};

interface IssueRecordSectionProps<T extends { id: string }> {
  title: string;
  subtitle: string;
  accent: SectionAccent;
  items: T[];
  defaultExpandedIds?: string[];
  renderHeader: (item: T, index: number) => ReactNode;
  renderBody: (item: T, index: number) => ReactNode;
  attachmentCount?: (item: T) => number;
}

export function IssueRecordSection<T extends { id: string }>({
  title,
  subtitle,
  accent,
  items,
  defaultExpandedIds = [],
  renderHeader,
  renderBody,
  attachmentCount,
}: IssueRecordSectionProps<T>) {
  const styles = accentStyles[accent];
  const [sectionOpen, setSectionOpen] = useState(true);
  const [expandedIds, setExpandedIds] = useState<string[]>(defaultExpandedIds);

  const toggleItem = (id: string) => {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleAll = () => {
    if (expandedIds.length === items.length) {
      setExpandedIds([]);
    } else {
      setExpandedIds(items.map((i) => i.id));
    }
  };

  if (!items.length) return null;

  return (
    <div className="space-y-2">
      <div
        className={cn(
          "flex items-center justify-between gap-2 rounded-lg border p-2.5 bg-gradient-to-r",
          styles.header
        )}
      >
        <div className="flex items-center gap-2 min-w-0">
          <div className={cn("w-1 h-7 rounded-full shrink-0", styles.bar)} />
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-foreground truncate">
              {title} ({items.length})
            </h3>
            <p className="text-xs text-muted-foreground truncate">{subtitle}</p>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className={cn("h-7 text-xs px-2", styles.btn)}
            onClick={toggleAll}
          >
            {expandedIds.length === items.length ? "Collapse all" : "Expand all"}
          </Button>
          <button
            type="button"
            onClick={() => setSectionOpen((o) => !o)}
            className="p-1.5 rounded-md hover:bg-background/80 transition-colors"
            aria-label={sectionOpen ? "Collapse section" : "Expand section"}
          >
            {sectionOpen ? (
              <ChevronUp className={cn("h-4 w-4", styles.icon)} />
            ) : (
              <ChevronDown className={cn("h-4 w-4", styles.icon)} />
            )}
          </button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {sectionOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25 }}
            className="space-y-2 overflow-hidden"
          >
            {items.map((item, index) => {
              const isExpanded = expandedIds.includes(item.id);
              const files = attachmentCount?.(item) ?? 0;

              return (
                <div
                  key={item.id}
                  className={cn("rounded-lg border overflow-hidden", styles.border)}
                >
                  <button
                    type="button"
                    onClick={() => toggleItem(item.id)}
                    className={cn(
                      "w-full flex items-center justify-between gap-2 px-3 py-2.5 text-left transition-colors",
                      styles.hover
                    )}
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <div
                        className={cn(
                          "w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0",
                          accent === "purple"
                            ? "bg-primary/15 text-primary"
                            : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                        )}
                      >
                        {index + 1}
                      </div>
                      <div className="min-w-0">{renderHeader(item, index)}</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {files > 0 && (
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <FileText className="h-3.5 w-3.5" />
                          {files}
                        </span>
                      )}
                      {isExpanded ? (
                        <ChevronUp className={cn("h-4 w-4", styles.icon)} />
                      ) : (
                        <ChevronDown className={cn("h-4 w-4", styles.icon)} />
                      )}
                    </div>
                  </button>

                  <AnimatePresence initial={false}>
                    {isExpanded && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="border-t border-border px-3 py-2.5 bg-card"
                      >
                        {renderBody(item, index)}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
