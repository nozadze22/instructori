"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryState } from "nuqs";
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  MapPinned,
  Pause,
  Pencil,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { AuthGate } from "@/features/auth/components/auth-gate";
import { useGetMe } from "@/features/auth/login/hooks/login";
import {
  useDeleteRoute,
  usePublicRoute,
  useRoute,
  useSaveRoute,
  useUnsaveRoute,
} from "@/features/routes/hooks/routes";
import { useRouteSimulation } from "@/features/routes/hooks/use-route-simulation";
import type { RouteStep } from "@/features/routes/api/routes";
import type { PathPoint } from "@/features/routes/lib/route-actions";
import {
  defaultVoiceText,
  parseRoutePath,
} from "@/features/routes/lib/route-actions";
import {
  formatRouteCityLabel,
  resolveRouteDescription,
  resolveRouteTitle,
  isBatumiSourceKey,
  resolveStepVoiceText,
  routeVoiceLocaleFromAppLocale,
  type RouteContentLocale,
} from "@/features/routes/lib/route-i18n";
import { useLocale, useTranslations } from "next-intl";
import { NavStartChoiceDialog } from "@/features/routes/components/nav-start-choice-dialog";
import { StudentPickerDialog } from "@/features/routes/components/student-picker-dialog";
import { resolveRouteCity } from "@/features/routes/lib/resolve-route-city";
import type { InstructorStudent } from "@/features/profile/api/profile";
import { useWakeLock } from "@/hooks/use-wake-lock";
import { humanizeApiError } from "@/lib/api-errors";
import { searchParams } from "@/lib/search-params";
import { MapLoadingFallback } from "@/components/shared/map-loading-fallback";
import { RouteDetailSkeleton } from "@/features/routes/components/route-detail-skeleton";
import { cn } from "@/lib/utils";

const RouteMapView = dynamic(
  () =>
    import("@/features/routes/components/route-map-view").then(
      (mod) => mod.RouteMapView,
    ),
  {
    ssr: false,
    loading: () => <MapLoadingFallback />,
  },
);

type RouteDetailPageProps = {
  basePath: string;
  routeId: string;
  embedded?: boolean;
  publicView?: boolean;
};

function stepVoice(
  step: {
    action: Parameters<typeof defaultVoiceText>[0];
    voiceText: string | null;
    i18n?: unknown;
  },
  contentLocale: RouteContentLocale = "ka",
  commandFallback = "",
) {
  const localized =
    resolveStepVoiceText(step, contentLocale)?.trim() ||
    defaultVoiceText(step.action);
  return localized || commandFallback;
}

function metersBetween(a: PathPoint, b: PathPoint) {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

function LiveNavScreen({
  path,
  steps,
  activeStepIndex,
  current,
  simulation,
  onStop,
  studentName,
  voiceForStep,
}: {
  path: PathPoint[];
  steps: RouteStep[];
  activeStepIndex: number | null;
  current?: RouteStep;
  simulation: ReturnType<typeof useRouteSimulation>;
  onStop: () => void;
  studentName?: string;
  voiceForStep: (step: RouteStep, index: number) => string;
}) {
  const t = useTranslations("routeDetail");
  useWakeLock(true);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  const currentIndex =
    current != null ? steps.findIndex((s) => s.id === current.id) : -1;
  const currentVoiceText =
    current && currentIndex >= 0
      ? voiceForStep(current, currentIndex)
      : "";
  const cue =
    simulation.currentVoice || currentVoiceText || t("continueOnRoute");
  const speakText = simulation.currentVoice || currentVoiceText;
  const nextMeters =
    simulation.position && current
      ? Math.round(
          metersBetween(simulation.position, {
            lat: current.lat,
            lng: current.lng,
          }),
        )
      : null;

  return (
    <div className="fixed inset-0 z-[200] flex flex-col bg-black">
      <div className="relative min-h-0 flex-1">
        <RouteMapView
          path={path}
          commands={steps.map((step, index) => ({
            lat: step.lat,
            lng: step.lng,
            action: step.action,
            label: voiceForStep(step, index),
          }))}
          activeIndex={activeStepIndex ?? undefined}
          vehiclePosition={simulation.position}
          followVehicle={simulation.followCamera}
          showCommandMarkers={false}
          showVehicleMarker
          navigationMode
          headingDeg={simulation.headingDeg}
          traveledPath={simulation.traveledPath}
          aheadPath={simulation.aheadPath}
          className="absolute inset-0 h-full min-h-0 rounded-none border-none"
        />
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 space-y-2 p-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        {simulation.audioBlocked ? (
          <button
            type="button"
            className="pointer-events-auto mx-auto flex w-full max-w-lg items-center gap-3 rounded-2xl bg-amber-500 px-4 py-3 text-left text-sm font-semibold text-black shadow-lg"
            onClick={() => {
              if (!speakText) {
                void simulation.unlockAudio();
                return;
              }
              void simulation.speakCurrent(speakText, {
                action: current?.action,
              });
            }}
          >
            <VolumeX className="size-5 shrink-0" />
            <span>{t("tapUnlockAudio")}</span>
          </button>
        ) : null}
        <div className="pointer-events-auto mx-auto max-w-lg overflow-hidden rounded-3xl bg-[#1a73e8] text-white shadow-2xl">
          <div className="flex items-start gap-3 px-4 py-3.5">
            <div className="mt-0.5 flex size-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-lg font-black">
              {nextMeters != null ? `${nextMeters}` : "•"}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold tracking-wide text-white/80 uppercase">
                {current && currentIndex >= 0
                  ? voiceForStep(current, currentIndex).slice(0, 40)
                  : t("navigation")}
                {nextMeters != null
                  ? ` · ${t("metersShort", { n: nextMeters })}`
                  : ""}
              </p>
              <p className="mt-1 text-lg leading-6 font-semibold tracking-tight">
                {cue}
              </p>
            </div>
            <button
              type="button"
              className="flex size-10 shrink-0 items-center justify-center rounded-full bg-black/20"
              onClick={onStop}
              aria-label={t("closeNav")}
            >
              <X className="size-5" />
            </button>
          </div>
          {simulation.geoError ? (
            <p className="bg-black/20 px-4 py-2 text-sm text-amber-100">
              {simulation.geoError === "denied"
                ? t("geoDenied")
                : t("geoReadError")}
            </p>
          ) : null}
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="pointer-events-auto mx-auto flex max-w-lg items-center gap-2">
          <div className="rounded-2xl bg-black/70 px-4 py-3 text-white shadow-lg backdrop-blur-md">
            <p className="text-2xl font-black tabular-nums leading-none">
              {Math.round(simulation.speedKmh)}
            </p>
            <p className="mt-1 text-[10px] tracking-wide text-white/70 uppercase">
              {t("speedUnit")}
            </p>
          </div>
          <div className="min-w-0 flex-1 rounded-2xl bg-black/70 px-4 py-3 text-sm text-white shadow-lg backdrop-blur-md">
            <p className="truncate">
              {simulation.navigationStatus === "ACTIVE"
                ? t("followBlueLine")
                : simulation.navigationReason === "NOT_MOVING"
                  ? t("stoppedOnMap")
                  : simulation.navigationReason === "OFF_ROUTE"
                    ? t("returnToRoute")
                    : t("waitingGps")}
            </p>
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/20">
              <div
                className="h-full rounded-full bg-[#1a73e8]"
                style={{ width: `${simulation.progress}%` }}
              />
            </div>
          </div>
          <button
            type="button"
            className={cn(
              "flex size-12 shrink-0 items-center justify-center rounded-2xl shadow-lg",
              simulation.audioBlocked
                ? "bg-amber-500 text-black"
                : "bg-white/15 text-white backdrop-blur-md",
            )}
            disabled={!speakText && !simulation.audioBlocked}
            aria-label={t("repeatVoice")}
            onClick={() => {
              if (!speakText) {
                void simulation.unlockAudio();
                return;
              }
              void simulation.speakCurrent(speakText, {
                action: current?.action,
              });
            }}
          >
            {simulation.audioBlocked ? (
              <VolumeX className="size-5" />
            ) : (
              <Volume2 className="size-5" />
            )}
          </button>
          <button
            type="button"
            className="rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-black shadow-lg"
            onClick={onStop}
          >
            {t("finishNav")}
          </button>
        </div>
        {studentName ? (
          <p className="truncate text-center text-xs text-white/70">
            {t("studentLabel", { name: studentName })}
          </p>
        ) : null}
      </div>
    </div>
  );
}

function RouteDetailContent({
  basePath,
  routeId,
  embedded,
  publicView = false,
}: RouteDetailPageProps) {
  const router = useRouter();
  const { data: me } = useGetMe();
  const privateRouteQuery = useRoute(routeId, { enabled: !publicView });
  const publicRouteQuery = usePublicRoute(routeId, { enabled: publicView });
  const { data: route, isLoading, isError, error } = publicView
    ? publicRouteQuery
    : privateRouteQuery;
  const deleteRoute = useDeleteRoute();
  const saveRoute = useSaveRoute();
  const unsaveRoute = useUnsaveRoute();
  const [navStudent, setNavStudent] = useState<InstructorStudent | null>(null);
  const [navSolo, setNavSolo] = useState(false);
  const [startChoiceOpen, setStartChoiceOpen] = useState(false);
  const [studentPickerOpen, setStudentPickerOpen] = useQueryState(
    "studentModal",
    searchParams.studentModal.withOptions({
      history: "replace",
      shallow: true,
    }),
  );
  const [stepIndex, setStepIndex] = useState(0);
  const [commandQuery, setCommandQuery] = useState("");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const stepListRef = useRef<HTMLDivElement>(null);
  const canPickStudent =
    !publicView && (me?.role === "INSTRUCTOR" || me?.role === "ADMIN");
  const navConfigured = Boolean(navStudent) || navSolo;
  const appLocale = useLocale();
  const voiceLocale = useMemo((): RouteContentLocale => {
    const fromUi = routeVoiceLocaleFromAppLocale(appLocale);
    if (!route?.sourceKey || !isBatumiSourceKey(route.sourceKey)) {
      return "ka";
    }
    return fromUi;
  }, [appLocale, route?.sourceKey]);
  const t = useTranslations("routeDetail");
  const tCard = useTranslations("routeCard");

  const voiceForStep = useCallback(
    (step: RouteStep, index: number) =>
      stepVoice(
        step,
        voiceLocale,
        t("commandN", { n: String(index + 1).padStart(2, "0") }),
      ),
    [voiceLocale, t],
  );

  const openStudentPicker = () => {
    setStartChoiceOpen(false);
    void setStudentPickerOpen(true);
  };

  const closeStudentPicker = () => {
    void setStudentPickerOpen(false);
  };

  const steps = useMemo(() => route?.steps ?? [], [route?.steps]);
  const path = useMemo(() => parseRoutePath(route?.path), [route?.path]);

  const simCommands = useMemo(
    () =>
      steps.map((step, index) => ({
        id: step.id,
        lat: step.lat,
        lng: step.lng,
        action: step.action,
        distanceBeforeVoice: step.distanceBeforeVoice,
        voiceText: voiceForStep(step, index),
      })),
    [steps, voiceForStep],
  );

  const simulation = useRouteSimulation({
    routeId,
    path,
    commands: simCommands,
    ttsLocale: voiceLocale,
  });

  const activeStepIndex =
    simulation.activeCommandIndex ?? (steps.length ? stepIndex : null);
  const current =
    activeStepIndex != null ? steps[activeStepIndex] : steps[stepIndex];

  const visibleSteps = useMemo(() => {
    const q = commandQuery.trim().toLowerCase();
    if (!q) {
      return steps.map((step, index) => ({ step, index }));
    }
    return steps
      .map((step, index) => ({ step, index }))
      .filter(({ step, index }) =>
        voiceForStep(step, index).toLowerCase().includes(q),
      );
  }, [commandQuery, steps, voiceForStep]);

  useEffect(() => {
    if (activeStepIndex == null || !stepListRef.current) return;
    const active = stepListRef.current.querySelector<HTMLElement>(
      `[data-step-index="${activeStepIndex}"]`,
    );
    active?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [activeStepIndex]);

  const idleNavigationCopy =
    path.length < 2
      ? publicView
        ? t("noPath")
        : t("addPath")
      : publicView
        ? t("navHintPublic")
        : t("navHintOwner");

  const canEdit =
    !publicView &&
    !!me &&
    (me.role === "ADMIN" || route?.createdById === me.userId);
  const canSave =
    !publicView &&
    me?.role === "INSTRUCTOR" &&
    route?.visibility === "SYSTEM" &&
    route.isPublished &&
    route.createdById !== me.userId;
  const cityLabel = route
    ? formatRouteCityLabel(resolveRouteCity(route), appLocale)
    : null;
  const contentLocale: RouteContentLocale = route
    ? isBatumiSourceKey(route.sourceKey)
      ? voiceLocale
      : "ka"
    : "ka";
  const displayTitle = route ? resolveRouteTitle(route, contentLocale) : "";
  const displayDescription = route
    ? resolveRouteDescription(route, contentLocale, {
        emptyLabel: tCard("noDescription"),
        genericOfficial: tCard("officialDescription"),
      })
    : "";

  const beginNavigation = () => {
    void simulation.unlockAudio();
    simulation.start();
  };

  const startNavigation = () => {
    // iOS: audio unlock must run in the same tap as the button — before any await.
    void simulation.unlockAudio();

    if (simulation.running) {
      simulation.stop();
      return;
    }

    if (navConfigured) {
      beginNavigation();
      return;
    }

    if (canPickStudent) {
      setStartChoiceOpen(true);
      return;
    }

    beginNavigation();
  };

  const handleStartWithStudent = () => {
    openStudentPicker();
  };

  const handleStartWithoutStudent = () => {
    setNavStudent(null);
    setNavSolo(true);
    setStartChoiceOpen(false);
    beginNavigation();
  };

  const handleStudentSelect = (student: InstructorStudent) => {
    setNavStudent(student);
    setNavSolo(false);
    closeStudentPicker();
    beginNavigation();
  };

  const handleStopNavigation = () => {
    simulation.stop();
  };

  if (isLoading && !route) {
    return <RouteDetailSkeleton embedded={embedded} />;
  }

  if (isError || !route) {
    return (
      <p className="py-16 text-center text-sm text-destructive">
        {humanizeApiError(error)}
      </p>
    );
  }

  return (
    <div className={cn("space-y-8", !embedded && "py-10")}>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-3">
          <Link
            href={basePath}
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary"
          >
            <ArrowLeft className="size-4" />
            {publicView ? t("backToCatalog") : t("backToRoutes")}
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="outline"
              className={cn(
                "rounded-full border-white/10",
                route.visibility === "SYSTEM"
                  ? "bg-primary/15 text-primary"
                  : "bg-white/5 text-muted-foreground",
              )}
            >
              {route.visibility === "SYSTEM" ? tCard("system") : tCard("private")}
            </Badge>
            {route.isSaved ? (
              <Badge
                variant="outline"
                className="rounded-full border-primary/20 bg-primary/10 text-primary"
              >
                {tCard("saved")}
              </Badge>
            ) : null}
            {path.length >= 2 && steps.length > 0 ? (
              <Badge
                variant="outline"
                className="rounded-full border-emerald-500/20 bg-emerald-500/10 text-emerald-200"
              >
                {t("examNavigation")}
              </Badge>
            ) : null}
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">
            {displayTitle}
          </h1>
          {displayDescription ? (
            <p className="max-w-2xl text-sm leading-6 text-muted-foreground md:text-base">
              {displayDescription}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
            {cityLabel ? (
              <span className="inline-flex items-center gap-2 rounded-xl border border-primary/35 bg-primary/15 px-3 py-1.5 text-base font-bold text-primary">
                <MapPinned className="size-4 sm:size-5" />
                {cityLabel}
              </span>
            ) : null}
            <span className="inline-flex items-center">
              {t("pathPoints", { count: path.length })}
            </span>
            <span className="inline-flex items-center">
              {t("commandsCount", { count: route.steps.length })}
            </span>
            {!publicView ? <span>{route.createdBy.fullName}</span> : null}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {canSave ? (
            <Button
              variant="outline"
              className="h-10 rounded-xl border-white/10"
              disabled={saveRoute.isPending || unsaveRoute.isPending}
              onClick={() =>
                route.isSaved
                  ? unsaveRoute.mutate(route.id)
                  : saveRoute.mutate(route.id)
              }
            >
              {route.isSaved ? (
                <BookmarkCheck className="size-4 text-primary" />
              ) : (
                <Bookmark className="size-4" />
              )}
              {route.isSaved ? tCard("saved") : tCard("save")}
            </Button>
          ) : null}
          {canEdit ? (
            <Link
              href={`${basePath}/${route.id}/edit`}
              className={cn(
                buttonVariants({ variant: "outline" }),
                "h-10 rounded-xl border-white/10",
              )}
            >
              <Pencil className="size-4" />
              {tCard("edit")}
            </Link>
          ) : null}
          {canEdit ? (
            <>
              <Button
                type="button"
                variant="outline"
                className="h-10 rounded-xl border-destructive/30 text-destructive hover:bg-destructive/10"
                onClick={() => setDeleteOpen(true)}
              >
                <Trash2 className="size-4" />
                {t("removeRoute")}
              </Button>
              {deleteOpen
                ? createPortal(
                    <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
                      <AlertDialogContent className="max-w-md border-white/10 bg-surface-lowest shadow-2xl">
                        <AlertDialogHeader>
                          <AlertDialogTitle>{t("deleteTitle")}</AlertDialogTitle>
                          <AlertDialogDescription>
                            {t("deleteBody", { title: displayTitle })}
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
                          <AlertDialogAction
                            variant="destructive"
                            disabled={deleteRoute.isPending}
                            onClick={() =>
                              deleteRoute.mutate(route.id, {
                                onSuccess: () => router.push(basePath),
                              })
                            }
                          >
                            {t("deleteConfirm")}
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>,
                    document.body,
                  )
                : null}
            </>
          ) : null}
        </div>
      </div>

      <RouteMapView
        path={path}
        commands={steps.map((step, index) => ({
          lat: step.lat,
          lng: step.lng,
          action: step.action,
          label: voiceForStep(step, index),
        }))}
        activeIndex={activeStepIndex ?? undefined}
        vehiclePosition={simulation.position}
        followVehicle={false}
        showCommandMarkers
        showVehicleMarker
        className="h-90 md:h-105"
      />

      {simulation.running
        ? createPortal(
            <LiveNavScreen
              path={path}
              steps={steps}
              activeStepIndex={activeStepIndex}
              current={current}
              simulation={simulation}
              onStop={handleStopNavigation}
              studentName={navStudent?.fullName}
              voiceForStep={voiceForStep}
            />,
            document.body,
          )
        : null}

      <NavStartChoiceDialog
        open={startChoiceOpen}
        onOpenChange={setStartChoiceOpen}
        onWithStudent={handleStartWithStudent}
        onWithoutStudent={handleStartWithoutStudent}
      />

      <StudentPickerDialog
        open={Boolean(studentPickerOpen)}
        onOpenChange={(open) => {
          if (open) openStudentPicker();
          else closeStudentPicker();
        }}
        onSelect={handleStudentSelect}
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <section className="glass relative overflow-hidden rounded-[1.75rem] p-5 ring-1 ring-white/10 md:p-7 lg:col-span-7">
          <div className="pointer-events-none absolute inset-0 bg-linear-to-br from-primary/10 via-transparent to-transparent" />
          <div className="relative space-y-6">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-semibold tracking-[0.2em] text-primary uppercase">
                {publicView ? t("navigation") : t("liveNavigation")}
              </p>
              <span className="text-sm text-muted-foreground">
                {simulation.totalCommands > 0
                  ? `${simulation.passedCount}/${simulation.totalCommands} · ${Math.round(simulation.progress)}%`
                  : "0%"}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span
                className={cn(
                  "rounded-full border px-2.5 py-1",
                  simulation.navigationStatus === "ACTIVE"
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
                    : "border-amber-500/30 bg-amber-500/10 text-amber-200",
                )}
              >
                {simulation.navigationStatus === "ACTIVE"
                  ? t("statusOnRoute")
                  : simulation.navigationReason === "NOT_MOVING"
                    ? t("statusNotMoving")
                    : simulation.navigationReason === "OFF_ROUTE"
                      ? t("statusOffRoute")
                      : simulation.running
                        ? t("waitingGps")
                        : t("statusStopped")}
              </span>
              <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1">
                {Math.round(simulation.speedKmh)} {t("speedUnit")}
              </span>
              {simulation.accuracyM != null ? (
                <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1">
                  {t("gpsAccuracy", { n: Math.round(simulation.accuracyM) })}
                </span>
              ) : null}
            </div>

            {simulation.geoError ? (
              <p className="text-sm text-destructive">
                {simulation.geoError === "denied"
                  ? t("geoDeniedLong")
                  : simulation.geoError === "unsupported"
                    ? t("geoUnsupported")
                    : simulation.geoError === "timeout"
                      ? t("geoTimeout")
                      : t("geoUnavailable")}
              </p>
            ) : null}

            {simulation.audioBlocked ? (
              <button
                type="button"
                className="flex w-full items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2.5 text-left text-sm font-medium text-amber-100"
                onClick={() => {
                  const text =
                    simulation.currentVoice ||
                    (current && activeStepIndex != null
                      ? voiceForStep(current, activeStepIndex)
                      : "");
                  if (!text) {
                    void simulation.unlockAudio();
                    return;
                  }
                  void simulation.speakCurrent(text, {
                    action: current?.action,
                  });
                }}
              >
                <VolumeX className="size-4 shrink-0" />
                {t("iphoneAudio")}
              </button>
            ) : null}

            <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-300 ease-out"
                style={{ width: `${simulation.progress}%` }}
              />
            </div>

            {simulation.currentVoice || current ? (
              <div className="space-y-4">
                <p className="inline-flex items-center gap-2 text-sm font-semibold text-primary">
                  <Volume2 className="size-4" />
                  {current && activeStepIndex != null
                    ? voiceForStep(current, activeStepIndex).slice(0, 48) +
                      (voiceForStep(current, activeStepIndex).length > 48
                        ? "…"
                        : "")
                    : t("voiceCueLabel")}
                </p>
                <p className="text-xl leading-8 font-medium tracking-tight text-foreground md:text-2xl">
                  {simulation.currentVoice ||
                    (current && activeStepIndex != null
                      ? voiceForStep(current, activeStepIndex)
                      : "")}
                </p>
              </div>
            ) : (
              <p className="text-muted-foreground">{idleNavigationCopy}</p>
            )}

            <div className="flex flex-col gap-3">
              {navStudent ? (
                <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                  <span>
                    {t("studentLabel", { name: navStudent.fullName })}
                  </span>
                  {canPickStudent ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs text-primary"
                      onClick={openStudentPicker}
                    >
                      {t("changeStudent")}
                    </Button>
                  ) : null}
                </div>
              ) : navSolo ? (
                <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                  <span>{t("withoutStudent")}</span>
                  {canPickStudent ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs text-primary"
                      onClick={() => setStartChoiceOpen(true)}
                    >
                      {t("changeStudent")}
                    </Button>
                  ) : null}
                </div>
              ) : canPickStudent ? (
                <p className="text-sm text-muted-foreground">
                  {t("studentPickHint")}
                </p>
              ) : null}

              <div className="flex flex-wrap gap-2.5">
                <Button
                  type="button"
                  size="lg"
                  className="h-11 min-w-[11.5rem] rounded-2xl px-5 text-sm font-semibold shadow-lg shadow-primary/25 transition-transform hover:-translate-y-0.5"
                  disabled={!simulation.canRun}
                  onClick={startNavigation}
                >
                  {simulation.running ? (
                    <Pause className="size-4" />
                  ) : (
                    <Play className="size-4" />
                  )}
                  {simulation.running
                    ? t("pauseNavigation")
                    : navConfigured
                      ? t("continueNavigation")
                      : t("startNavigation")}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  className="h-11 rounded-2xl border-white/12 bg-white/5 px-4 text-sm font-medium backdrop-blur-sm hover:bg-white/10"
                  onClick={() => simulation.reset()}
                >
                  <RotateCcw className="size-4" />
                  {t("reset")}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  className="h-11 rounded-2xl border-white/12 bg-white/5 px-4 text-sm font-medium backdrop-blur-sm hover:bg-white/10"
                  disabled={!current && !simulation.currentVoice}
                  onClick={() => {
                    const text =
                      simulation.currentVoice ||
                      (current && activeStepIndex != null
                        ? voiceForStep(current, activeStepIndex)
                        : "");
                    if (!text) {
                      void simulation.unlockAudio();
                      return;
                    }
                    void simulation.speakCurrent(text, {
                      action: current?.action,
                    });
                  }}
                >
                  <Volume2 className="size-4" />
                  {t("repeatVoice")}
                </Button>

                {!publicView ? (
                  <>
                    <Button
                      type="button"
                      variant="secondary"
                      size="lg"
                      className="h-11 rounded-2xl px-4 text-sm font-medium"
                      disabled={stepIndex === 0}
                      onClick={() =>
                        setStepIndex((prev) => Math.max(0, prev - 1))
                      }
                    >
                      <SkipBack className="size-4" />
                      {t("prev")}
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="lg"
                      className="h-11 rounded-2xl px-4 text-sm font-medium"
                      disabled={stepIndex >= steps.length - 1}
                      onClick={() =>
                        setStepIndex((prev) =>
                          Math.min(steps.length - 1, prev + 1),
                        )
                      }
                    >
                      {t("next")}
                      <SkipForward className="size-4" />
                    </Button>
                  </>
                ) : null}
              </div>
            </div>
          </div>
        </section>

        <aside className="space-y-3 lg:col-span-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold tracking-tight">
              {t("commandList")}
            </h2>
            <span className="text-xs text-muted-foreground">
              {t("commandsTotal", { count: steps.length })}
            </span>
          </div>
          {publicView && steps.length > 6 ? (
            <input
              type="search"
              value={commandQuery}
              onChange={(event) => setCommandQuery(event.target.value)}
              placeholder={t("searchCommands")}
              className="h-10 w-full rounded-xl border border-white/10 bg-surface-lowest px-3 text-sm outline-none transition-colors focus:border-primary/50"
            />
          ) : null}
          <div
            ref={stepListRef}
            className="max-h-[min(70vh,32rem)] space-y-2 overflow-y-auto rounded-2xl border border-white/8 bg-surface-lowest/40 p-2 [-ms-overflow-style:none] [scrollbar-width:thin] md:p-3"
          >
            {visibleSteps.length === 0 ? (
              <p className="px-3 py-8 text-center text-sm text-muted-foreground">
                {t("commandNotFound")}
              </p>
            ) : (
              visibleSteps.map(({ step, index }) => (
                <button
                  key={step.id}
                  type="button"
                  data-step-index={index}
                  onClick={() => setStepIndex(index)}
                  className={cn(
                    "w-full cursor-pointer rounded-xl border p-3.5 text-left transition-all md:p-4",
                    index === activeStepIndex
                      ? "border-primary bg-primary/10"
                      : "border-white/10 bg-surface-low/60 hover:bg-white/5",
                  )}
                >
                  <div className="flex items-start gap-3">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-xs font-bold text-primary">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold leading-5 wrap-break-word">
                        {voiceForStep(step, index)}
                      </p>
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

export function RouteDetailPage(props: RouteDetailPageProps) {
  if (props.publicView) {
    return <RouteDetailContent {...props} />;
  }

  const roles = props.basePath.startsWith("/admin")
    ? (["ADMIN"] as const)
    : (["ADMIN", "INSTRUCTOR"] as const);

  return (
    <AuthGate
      roles={[...roles]}
      accessStatuses={
        props.basePath.startsWith("/admin") ? undefined : ["ACTIVE"]
      }
      redirectTo={props.basePath.startsWith("/admin") ? "/" : "/pending"}
      loginRedirect="/login"
    >
      <RouteDetailContent {...props} />
    </AuthGate>
  );
}
