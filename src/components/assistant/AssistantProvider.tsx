"use client";

import { createContext, useCallback, useContext, useRef, type ReactNode } from "react";
import Assistant from "./Assistant";

const AssistantContext = createContext<(() => void) | null>(null);

export function AssistantProvider({ children }: { children: ReactNode }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const openAssistant = useCallback(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    inputRef.current?.focus();
  }, []);

  return (
    <AssistantContext.Provider value={openAssistant}>
      {children}
      <Assistant dialogRef={dialogRef} inputRef={inputRef} />
    </AssistantContext.Provider>
  );
}

type TriggerProps = {
  label: string;
  animationTarget: string;
  children: ReactNode;
};

export function AssistantTrigger({ label, animationTarget, children }: TriggerProps) {
  const openAssistant = useContext(AssistantContext);

  return (
    <button
      type="button"
      aria-label={label}
      aria-haspopup="dialog"
      aria-controls="assistant-dialog"
      data-anim-target={animationTarget}
      className="amber-letter-anim nav-link cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-400"
      onClick={openAssistant ?? undefined}
    >
      {children}
    </button>
  );
}
