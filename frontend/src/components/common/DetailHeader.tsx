"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";

interface Crumb {
  title?: string;
  link?: string; // if no link = not clickable
  className?: string;
}

interface DetailHeaderProps {
  breadcrumbs?: Crumb[];
  className?: string;
}

const DetailHeader = ({
  breadcrumbs = [],
  className = "",
}: DetailHeaderProps) => {
  return (
    <div className={className}>
      {/* Breadcrumb Section */}
      {breadcrumbs.length > 0 && (
        <nav aria-label="Breadcrumb" className="mb-2 flex flex-wrap items-center gap-1.5 text-sm text-slate-600">
          {breadcrumbs.map((crumb, idx) => (
            <div key={idx} className="flex min-w-0 items-center gap-1.5">
              {crumb.link ? (
                <Link
                  href={crumb.link}
                  className="truncate transition-colors hover:text-primary hover:underline"
                >
                  {crumb.title}
                </Link>
              ) : (
                <span className="truncate font-medium text-slate-900" aria-current="page">
                  {crumb.title}
                </span>
              )}

              {idx < breadcrumbs.length - 1 && (
                <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
              )}
            </div>
          ))}
        </nav>
      )}
    </div>
  );
};

export default DetailHeader;
