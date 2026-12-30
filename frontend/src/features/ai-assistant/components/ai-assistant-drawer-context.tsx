"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type AiAssistantDrawerContextValue = {
  open: boolean;
  setOpen: (open: boolean) => void;
  openAssistant: () => void;
  closeAssistant: () => void;
};

const AiAssistantDrawerContext =
  createContext<AiAssistantDrawerContextValue | null>(null);

export function AiAssistantDrawerProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  const openAssistant = useCallback(() => setOpen(true), []);
  const closeAssistant = useCallback(() => setOpen(false), []);

  const value = useMemo(
    () => ({ open, setOpen, openAssistant, closeAssistant }),
    [open, openAssistant, closeAssistant],
  );

  return (
    <AiAssistantDrawerContext.Provider value={value}>
      {children}
    </AiAssistantDrawerContext.Provider>
  );
}

export function useAiAssistantDrawer() {
  const ctx = useContext(AiAssistantDrawerContext);
  if (!ctx) {
    throw new Error(
      "useAiAssistantDrawer must be used within AiAssistantDrawerProvider",
    );
  }
  return ctx;
}
