"use client";

import { APIProvider, useApiLoadingStatus } from "@vis.gl/react-google-maps";
import { AlertTriangle, ExternalLink, Map } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import {
  PRODUCTION_APP_ORIGINS,
  resolvePublicSiteUrl,
} from "@/lib/site-config";

const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "";

type MapsErrorInfo = {
  title: string;
  body: string;
  steps: string[];
  docsUrl?: string;
  docsLabel?: string;
};

function explainMapsError(error: unknown): MapsErrorInfo {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : String(error ?? "");

  const origin =
    typeof window !== "undefined" ? window.location.origin : resolvePublicSiteUrl();

  const referrerHints = [
    ...new Set([
      `${origin}/*`,
      "http://localhost:3001/*",
      "http://127.0.0.1:3001/*",
      ...PRODUCTION_APP_ORIGINS.map((base) => `${base}/*`),
    ]),
  ];

  if (/RefererNotAllowed/i.test(message)) {
    return {
      title: "API key-ს localhost არ აქვს ნებადართული",
      body: "NEXT_PUBLIC_GOOGLE_MAPS_API_KEY სწორადაა ჩაწერილი, მაგრამ Google Cloud-ში HTTP referrers-ის შეზღუდვა არ უშვებს ამ გვერდს.",
      steps: [
        "Google Cloud Console → APIs & Services → Credentials",
        "აირჩიე შენი Maps API key → Application restrictions → HTTP referrers",
        ...referrerHints.map((hint) => `დაამატე: ${hint}`),
        "Maps JavaScript API და Directions API უნდა ჩართული იყოს",
        "1-2 წუთში განაახლე გვერდი",
      ],
      docsUrl:
        "https://console.cloud.google.com/google/maps-apis/credentials",
      docsLabel: "Google Cloud Credentials",
    };
  }

  if (/BillingNotEnabled/i.test(message)) {
    return {
      title: "Google Maps Billing არ არის ჩართული",
      body: "API key სწორია, მაგრამ Google Cloud პროექტზე Billing უნდა ჩართო. ამის გარეშე რუკა არ იმუშავებს.",
      steps: [
        "Google Cloud Console → Billing",
        "პროექტს მიაბი გადახდის ანგარიში (free trial საკმარისია)",
        "APIs & Services → ჩართე Maps JavaScript API და Directions API",
        "განაახლე გვერდი",
      ],
      docsUrl: "https://console.cloud.google.com/project/_/billing/enable",
      docsLabel: "Google Cloud Billing",
    };
  }

  if (/InvalidKey|ApiNotActivated|Unauthorized/i.test(message)) {
    return {
      title: "Google Maps API key პრობლემა",
      body: "შეამოწმე NEXT_PUBLIC_GOOGLE_MAPS_API_KEY და ჩართული API-ები.",
      steps: [
        "frontend/.env-ში NEXT_PUBLIC_GOOGLE_MAPS_API_KEY სწორია?",
        "Maps JavaScript API, Directions API (და Routes API) ჩართულია?",
        `HTTP referrers-ში დაუშვი ${origin}/*`,
        "pnpm dev გადატვირთე .env-ის შეცვლის შემდეგ",
      ],
      docsUrl:
        "https://console.cloud.google.com/google/maps-apis/credentials",
      docsLabel: "Google Cloud Credentials",
    };
  }

  return {
    title: "Google Maps ვერ ჩაიტვირთა",
    body: message || "უცნობი შეცდომა Maps API-დან.",
    steps: [
      "ბრაუზერის Console (F12) გახსენი და ნახე ზუსტი შეცდომა",
      "API key restrictions და billing შეამოწმე Google Cloud-ში",
      "გვერდი განაახლე",
    ],
    docsUrl:
      "https://developers.google.com/maps/documentation/javascript/error-messages",
    docsLabel: "Maps error docs",
  };
}

function isBillingMapsError(error: unknown): boolean {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : String(error ?? "");
  return /BillingNotEnabled/i.test(message);
}

function useMapsErrorInfo(error: unknown): MapsErrorInfo {
  const t = useTranslations("routeDetail");

  return useMemo(() => {
    if (isBillingMapsError(error)) {
      return {
        title: t("mapsBillingTitle"),
        body: t("mapsBillingBody"),
        steps: [
          t("mapsBillingStep1"),
          t("mapsBillingStep2"),
          t("mapsBillingStep3"),
          t("mapsBillingStep4"),
        ],
        docsUrl: "https://console.cloud.google.com/project/_/billing/enable",
        docsLabel: "Google Cloud Billing",
      };
    }
    return explainMapsError(error);
  }, [error, t]);
}

function MapsSetupFromError({
  error,
  compact,
}: {
  error: unknown;
  compact?: boolean;
}) {
  const info = useMapsErrorInfo(error);
  return <MapsSetupPanel compact={compact} {...info} />;
}

function captureMapsConsoleError(args: unknown[]): string | null {
  const text = args.map((arg) => String(arg)).join(" ");
  if (/RefererNotAllowed/i.test(text)) return "RefererNotAllowedMapError";
  if (/BillingNotEnabled/i.test(text)) return "BillingNotEnabledMapError";
  if (/InvalidKeyMapError/i.test(text)) return "InvalidKeyMapError";
  if (/ApiNotActivatedMapError/i.test(text)) return "ApiNotActivatedMapError";
  return null;
}

function DefaultMapsFallback({ compact }: { compact?: boolean }) {
  return (
    <div
      className={
        compact
          ? "flex h-full min-h-0 flex-col items-center justify-center gap-2 bg-surface-lowest px-4 py-6 text-center"
          : "flex h-[min(72vh,720px)] min-h-[520px] flex-col items-center justify-center gap-2 bg-surface-lowest px-6 text-center"
      }
    >
      <span className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <Map className="size-5" />
      </span>
      <p className="text-sm font-medium text-foreground">
        Google Maps ვერ ჩაიტვირთა
      </p>
      <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">
        მარშრუტი სქემატურ რუკაზე ჩანს (fallback). სრული რუკისთვის API key-ის
        referrers-ში დაამატე localhost.
      </p>
    </div>
  );
}

function MapsLoadGuard({
  children,
  compact,
  fallback,
  showSetupHelp,
}: {
  children: ReactNode;
  compact?: boolean;
  fallback?: ReactNode;
  showSetupHelp?: boolean;
}) {
  const tCommon = useTranslations("common");
  const status = useApiLoadingStatus();
  const [runtimeError, setRuntimeError] = useState<string | null>(null);

  useEffect(() => {
    const onAuthFailure = () => {
      setRuntimeError((prev) => prev ?? "AuthFailure");
    };

    window.gm_authFailure = onAuthFailure;

    const originalError = console.error;
    console.error = (...args: unknown[]) => {
      const captured = captureMapsConsoleError(args);
      if (captured) {
        setRuntimeError(captured);
        return;
      }
      originalError.apply(console, args as Parameters<typeof console.error>);
    };

    return () => {
      if (window.gm_authFailure === onAuthFailure) {
        delete window.gm_authFailure;
      }
      console.error = originalError;
    };
  }, []);

  const mapsUnavailable =
    status === "AUTH_FAILURE" ||
    status === "FAILED" ||
    runtimeError != null;

  if (mapsUnavailable) {
    if (showSetupHelp && runtimeError) {
      return <MapsSetupFromError error={runtimeError} compact={compact} />;
    }
    if (fallback) return <>{fallback}</>;
    return <DefaultMapsFallback compact={compact} />;
  }

  if (status !== "LOADED") {
    return (
      <div
        className={
          compact
            ? "flex h-full min-h-0 items-center justify-center bg-surface-lowest text-sm text-muted-foreground"
            : "flex h-[min(72vh,720px)] min-h-[520px] items-center justify-center bg-surface-lowest text-sm text-muted-foreground"
        }
      >
        {tCommon("mapLoading")}
      </div>
    );
  }

  return children;
}

function MapsSetupPanel({
  title,
  body,
  steps,
  docsUrl,
  docsLabel,
  compact = false,
}: MapsErrorInfo & { compact?: boolean }) {
  return (
    <div
      className={
        compact
          ? "flex h-full min-h-0 items-center justify-center bg-surface-lowest px-4 py-6"
          : "flex h-[min(72vh,720px)] min-h-[520px] items-center justify-center bg-surface-lowest px-6"
      }
    >
      <div className="max-w-lg rounded-2xl border border-amber-500/30 bg-amber-500/10 p-6 text-left shadow-xl">
        <div className="mb-3 flex items-center gap-2 text-amber-200">
          <AlertTriangle className="size-5 shrink-0" />
          <h3 className="text-base font-semibold tracking-tight">{title}</h3>
        </div>
        <p className="text-sm leading-relaxed text-muted-foreground">{body}</p>
        <ol className="mt-4 list-decimal space-y-1.5 pl-4 text-sm text-foreground/90">
          {steps.map((step, index) => (
            <li key={`${index}-${step}`}>{step}</li>
          ))}
        </ol>
        {docsUrl ? (
          <a
            href={docsUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
          >
            {docsLabel ?? "დოკუმენტაცია"}
            <ExternalLink className="size-3.5" />
          </a>
        ) : null}
      </div>
    </div>
  );
}

declare global {
  interface Window {
    gm_authFailure?: () => void;
  }
}

export function GoogleMapsProvider({
  children,
  compact = false,
  fallback,
  showSetupHelp = false,
}: {
  children: ReactNode;
  compact?: boolean;
  fallback?: ReactNode;
  /** When true, show detailed setup panel instead of silent fallback. */
  showSetupHelp?: boolean;
}) {
  const [providerError, setProviderError] = useState<unknown>(null);

  if (!apiKey || apiKey === "your_google_maps_api_key") {
    if (fallback) return <>{fallback}</>;
    if (showSetupHelp) {
      return (
        <MapsSetupPanel
          compact={compact}
          title="Google Maps API key აკლია"
          body="ლოკალურად დაამატე NEXT_PUBLIC_GOOGLE_MAPS_API_KEY frontend/.env-ში და გადატვირთე pnpm dev."
          steps={[
            "frontend/.env → NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=...",
            "pnpm dev გადატვირთე",
            "Vercel/production-ზე Environment Variables-შიც ჩაწერე",
          ]}
          docsUrl="https://console.cloud.google.com/google/maps-apis/credentials"
          docsLabel="Google Cloud Credentials"
        />
      );
    }
    return <DefaultMapsFallback compact={compact} />;
  }

  if (providerError) {
    if (showSetupHelp) {
      return <MapsSetupFromError error={providerError} compact={compact} />;
    }
    if (fallback) return <>{fallback}</>;
    return <DefaultMapsFallback compact={compact} />;
  }

  return (
    <APIProvider apiKey={apiKey} onError={(error) => setProviderError(error)}>
      <MapsLoadGuard
        compact={compact}
        fallback={fallback}
        showSetupHelp={showSetupHelp}
      >
        {children}
      </MapsLoadGuard>
    </APIProvider>
  );
}
