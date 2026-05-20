"use client";

import { motion } from "framer-motion";
import { Check, Dot, Loader2 } from "lucide-react";
import type { GuidelineSection } from "@/redux/types/issueReportingGuideline";

export type { GuidelineItem, GuidelineSection } from "@/redux/types/issueReportingGuideline";

interface GuidelinesCardProps {
  guidelines: GuidelineSection[];
  isLoading?: boolean;
}

function SectionBlock({ section }: { section: GuidelineSection }) {
  return (
    <div className="space-y-3">
      <h2 className="text-lg font-bold text-primary">{section.section}</h2>
      {section.intro && (
        <p className="text-sm text-muted-foreground">{section.intro}</p>
      )}
      <ul className="space-y-3">
        {section.items.map((item, idx) => (
          <li key={idx} className="flex flex-col gap-1.5">
            <div className="flex items-start gap-2.5">
              <Check className="h-4 w-4 text-primary mt-0.5 shrink-0" />
              <p className="text-sm font-medium text-foreground leading-relaxed">
                {item.text}
              </p>
            </div>
            {item.sub && item.sub.length > 0 && (
              <ul className="ml-6 space-y-1">
                {item.sub.map((subItem, subIdx) => (
                  <li key={subIdx} className="flex items-start gap-2">
                    <Dot className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {subItem}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function GuidelinesCard({ guidelines, isLoading }: GuidelinesCardProps) {
  if (isLoading) {
    return (
      <div className="rounded-xl border border-border bg-card p-5 shadow-sm h-fit flex items-center justify-center gap-2 text-sm text-muted-foreground min-h-[200px]">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading guidelines…
      </div>
    );
  }

  if (!guidelines.length) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="rounded-xl border border-border bg-card p-4 shadow-sm h-fit space-y-6"
    >
      {guidelines.map((section, i) => (
        <div
          key={`${section.section}-${i}`}
          className={i > 0 ? "pt-5 border-t border-border" : undefined}
        >
          <SectionBlock section={section} />
        </div>
      ))}
    </motion.div>
  );
}
