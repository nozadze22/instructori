"use client";

import { PwaInstallProvider } from "@/components/shared/pwa-install-provider";
import { Toaster } from "@/components/ui/sonner";
import { ChatDrawerProvider } from "@/features/chat/components/chat-drawer-context";
import { ChatDrawer } from "@/features/chat/components/chat-drawer";
import { AiAssistantDrawerProvider } from "@/features/ai-assistant/components/ai-assistant-drawer-context";
import { AiAssistantDrawer } from "@/features/ai-assistant/components/ai-assistant-drawer";
import { ChatSocketProvider } from "@/features/chat/components/chat-socket-provider";
import { NotificationSocketProvider } from "@/features/notifications/components/notification-socket-provider";
import { getQueryClient } from "@/lib/query-client";
import { QueryClientProvider } from "@tanstack/react-query";
import dynamic from "next/dynamic";
import { NuqsAdapter } from "nuqs/adapters/next/app";

const ReactQueryDevtools =
  process.env.NODE_ENV === "development"
    ? dynamic(
        () =>
          import("@tanstack/react-query-devtools").then(
            (mod) => mod.ReactQueryDevtools,
          ),
        { ssr: false },
      )
    : () => null;

export function Providers({ children }: { children: React.ReactNode }) {
  const queryClient = getQueryClient();

  return (
    <NuqsAdapter>
      <QueryClientProvider client={queryClient}>
        <ChatDrawerProvider>
          <AiAssistantDrawerProvider>
            <ChatSocketProvider>
              <NotificationSocketProvider>
                <PwaInstallProvider>{children}</PwaInstallProvider>
                <ChatDrawer />
                <AiAssistantDrawer />
              </NotificationSocketProvider>
            </ChatSocketProvider>
          </AiAssistantDrawerProvider>
        </ChatDrawerProvider>
        <Toaster richColors closeButton position="top-right" />
        {process.env.NODE_ENV === "development" ? (
          <ReactQueryDevtools initialIsOpen={false} />
        ) : null}
      </QueryClientProvider>
    </NuqsAdapter>
  );
}
