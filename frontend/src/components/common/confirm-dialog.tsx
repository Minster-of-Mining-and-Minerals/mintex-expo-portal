"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AlertTriangle, HelpCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export interface ConfirmOptions {
  /** The question, naming what is affected, e.g. "Delete this event?" */
  title: ReactNode;
  /** What happens next, e.g. whether it can be undone. */
  description?: ReactNode;
  /** Names the action, e.g. "Delete event" (never just "OK"). */
  confirmLabel: string;
  cancelLabel?: string;
  /** Red confirm button, for deleting or removing. */
  destructive?: boolean;
}

type Pending = { options: ConfirmOptions; resolve: (ok: boolean) => void };

let openHost: ((pending: Pending) => void) | null = null;

/**
 * Ask before an action: `if (!(await confirmDialog({ … }))) return;`
 * Resolves to true only when the confirm button is pressed.
 * Needs <ConfirmHost /> mounted (see the private layout).
 */
export function confirmDialog(options: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    if (!openHost) {
      // No host on this page: never run the action without asking.
      resolve(false);
      return;
    }
    openHost({ options, resolve });
  });
}

export function ConfirmHost() {
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((ok: boolean) => void) | null>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    openHost = (pending) => {
      // A second question replaces the first, which counts as "no".
      resolver.current?.(false);
      resolver.current = pending.resolve;
      setOptions(pending.options);
      setOpen(true);
    };
    return () => {
      openHost = null;
      resolver.current?.(false);
      resolver.current = null;
    };
  }, []);

  const answer = (ok: boolean) => {
    resolver.current?.(ok);
    resolver.current = null;
    setOpen(false);
  };

  const Icon = options?.destructive ? AlertTriangle : HelpCircle;

  return (
    <Dialog open={open} onOpenChange={(next) => !next && answer(false)}>
      <DialogContent
        role="alertdialog"
        showCloseButton={false}
        className="sm:max-w-md"
        onInteractOutside={(e) => e.preventDefault()}
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          cancelRef.current?.focus();
        }}
        {...(options?.description ? {} : { "aria-describedby": undefined })}
      >
        <div className="flex items-start gap-3">
          <div
            aria-hidden="true"
            className={
              options?.destructive
                ? "flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-700"
                : "flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-primary"
            }
          >
            <Icon className="h-5 w-5" />
          </div>
          <DialogHeader className="min-w-0 flex-1 gap-1 pt-1.5 text-left">
            <DialogTitle className="break-words text-base">{options?.title}</DialogTitle>
            {options?.description && (
              <DialogDescription>{options.description}</DialogDescription>
            )}
          </DialogHeader>
        </div>
        <DialogFooter>
          <Button ref={cancelRef} variant="outline" onClick={() => answer(false)}>
            {options?.cancelLabel || "Cancel"}
          </Button>
          <Button
            variant={options?.destructive ? "destructive" : "default"}
            onClick={() => answer(true)}
          >
            {options?.confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
