"use client";

import { useEffect, type ReactNode } from "react";

const SW_URL = "/serwist/sw.js";

/**
 * Registers the Serwist service worker on the client.
 * `@serwist/turbopack/react` is avoided on purpose: `@serwist/turbopack` is
 * listed in `serverExternalPackages`, so importing its provider breaks SSR.
 */
export function AppSerwistProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    const enabled =
      process.env.NODE_ENV !== "development" && "serviceWorker" in navigator;

    let registration: Promise<ServiceWorkerRegistration | null> | null = null;
    if (enabled) {
      registration = new Promise<void>((resolve) => {
        if (document.readyState === "complete") resolve();
        else window.addEventListener("load", () => resolve(), { once: true });
      })
        .then(() =>
          navigator.serviceWorker.register(SW_URL, {
            scope: "/",
            type: "module",
          }),
        )
        .catch(() => null);
    }

    const cacheUrl = (url?: string | URL | null) => {
      if (!registration || !window.navigator.onLine || !url) return;
      void registration.then((reg) => {
        const sw = reg?.active ?? reg?.waiting ?? reg?.installing;
        sw?.postMessage({ type: "CACHE_URLS", payload: { urlsToCache: [url] } });
      });
    };
    const cacheCurrentPathname = () => cacheUrl(window.location.pathname);
    const reload = () => location.reload();

    const { pushState, replaceState } = history;
    if (enabled) {
      history.pushState = (...args) => {
        pushState.apply(history, args);
        cacheUrl(args[2]);
      };
      history.replaceState = (...args) => {
        replaceState.apply(history, args);
        cacheUrl(args[2]);
      };
      window.addEventListener("online", cacheCurrentPathname);
    }
    window.addEventListener("online", reload);

    return () => {
      history.pushState = pushState;
      history.replaceState = replaceState;
      window.removeEventListener("online", cacheCurrentPathname);
      window.removeEventListener("online", reload);
    };
  }, []);

  return children;
}
