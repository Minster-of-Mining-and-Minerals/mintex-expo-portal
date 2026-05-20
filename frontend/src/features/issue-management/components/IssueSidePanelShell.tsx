"use client";

import { motion } from "framer-motion";
import { X } from "lucide-react";
import type { ReactNode } from "react";

interface IssueSidePanelShellProps {
  title: string;
  subtitle?: string;
  onClose?: () => void;
  children: ReactNode;
}

export function IssueSidePanelShell({
  title,
  subtitle,
  onClose,
  children,
}: IssueSidePanelShellProps) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 100 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 100 }}
      transition={{ duration: 0.35, ease: "easeInOut" }}
      className="absolute top-0 right-0 z-20 w-full lg:w-[360px] bg-card border-l border-border h-full rounded-r-lg flex flex-col shadow-lg overflow-y-auto"
    >
      <motion.div className="p-6 relative border-b border-border bg-primary shrink-0">
        <h2 className="text-xl font-bold text-primary-foreground">{title}</h2>
        {subtitle && (
          <p className="text-primary-foreground/90 text-sm mt-1">{subtitle}</p>
        )}
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="absolute top-5 right-5 text-primary-foreground hover:text-primary-foreground/80 transition-colors"
            aria-label="Close panel"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </motion.div>
      <div className="flex flex-col px-4 py-4 gap-3 flex-1">{children}</div>
    </motion.div>
  );
}
