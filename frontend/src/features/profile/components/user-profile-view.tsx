"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from "recharts";
import {
  BadgeCheck,
  BarChart3,
  CalendarDays,
  Camera,
  Check,
  Clock3,
  ClipboardCheck,
  ChevronDown,
  Home,
  KeyRound,
  Mail,
  MapPin,
  MessageSquare,
  LineChart as LineChartIcon,
  Pencil,
  Phone,
  Route,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  TrendingUp,
  Trophy,
  UserRound as UserRoundIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ImageUpload } from "@/components/shared/image-upload";
import { Loading } from "@/components/shared/loading";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { userInitials } from "@/lib/user-display";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { cn } from "@/lib/utils";
import { ProfileAccountSettingsCard } from "@/features/profile/components/profile-account-settings-card";
import { useStudentPracticeOverview } from "@/features/driving-practice/hooks/driving-sessions";
import {
  useRemoveProfileAvatar,
  useGetInstructorGroup,
  useJoinInstructorGroup,
  useUpdateProfile,
  useUploadProfileAvatar,
} from "@/features/profile/hooks/profile";
import type { ImageUploadChangePayload } from "@/components/shared/image-upload";

const HOURS_GOAL = 40;

const categoryChartConfig = {
  count: { label: "შეცდომები", color: "var(--primary)" },
} satisfies ChartConfig;

const trendChartConfig = {
  mistakeCount: { label: "შეცდომები", color: "var(--primary)" },
} satisfies ChartConfig;

const readinessChartConfig = {
  value: { label: "პროცენტი", color: "var(--primary)" },
  rest: { label: "დარჩენილი", color: "var(--muted)" },
} satisfies ChartConfig;

function formatShortDate(value: string) {
  try {
    return new Intl.DateTimeFormat("ka-GE", {
      day: "2-digit",
      month: "short",
    }).format(new Date(value));
  } catch {
    return value;
  }
}

function HoursProgressBar({ progress }: { progress: number }) {
  return (
    <div
      className="h-2 w-full overflow-hidden rounded-full bg-surface-low"
      role="progressbar"
      aria-valuenow={progress}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="h-full rounded-full bg-primary transition-all duration-500"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}

const profileInputClass = cn(
  "h-11 rounded-xl border border-slate-200/90 bg-white px-3.5 text-sm text-foreground shadow-[inset_0_1px_2px_rgb(0_0_0_/_4%)]",
  "ring-1 ring-slate-900/[0.04] transition-[border-color,box-shadow]",
  "placeholder:text-muted-foreground/60",
  "focus-visible:border-primary/50 focus-visible:ring-2 focus-visible:ring-primary/15",
  "read-only:border-slate-200/80 read-only:bg-slate-50/90 read-only:text-foreground read-only:shadow-none",
  "dark:border-white/15 dark:bg-surface-container dark:ring-white/5",
  "dark:read-only:border-white/12 dark:read-only:bg-surface-container/80",
);

const profileTextareaClass = cn(
  "min-h-28 rounded-xl border border-slate-200/90 bg-white px-3.5 py-3 text-sm text-foreground shadow-[inset_0_1px_2px_rgb(0_0_0_/_4%)]",
  "ring-1 ring-slate-900/[0.04] transition-[border-color,box-shadow]",
  "placeholder:text-muted-foreground/60",
  "focus-visible:border-primary/50 focus-visible:ring-2 focus-visible:ring-primary/15",
  "dark:border-white/15 dark:bg-surface-container dark:ring-white/5",
);

function AnalyticsPanel({
  title,
  subtitle,
  children,
  className,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex min-h-[300px] flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-gradient-to-b from-white to-slate-50/90 p-5 shadow-sm",
        "dark:border-white/10 dark:from-surface-container dark:to-surface-low",
        className,
      )}
    >
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      {subtitle ? (
        <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>
      ) : null}
      <div className="mt-4 flex flex-1 flex-col justify-center">{children}</div>
    </div>
  );
}

function MistakesEmptyIllustration() {
  const barHeights = [88, 62, 72, 48, 56];
  return (
    <div className="relative overflow-hidden rounded-xl border border-dashed border-primary/25 bg-gradient-to-br from-primary/[0.06] via-white to-primary/[0.03] px-4 py-5 dark:via-surface-container">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-6 -top-6 size-24 rounded-full bg-primary/10 blur-2xl"
      />
      <div className="flex h-36 items-end justify-center gap-2 sm:gap-2.5">
        {barHeights.map((height, index) => (
          <div
            key={index}
            className="w-7 rounded-t-lg bg-gradient-to-t from-primary/35 to-primary/10 sm:w-8"
            style={{ height: `${height}%`, opacity: 0.35 + index * 0.08 }}
          />
        ))}
      </div>
      <EmptyHintCard
        icon={ClipboardCheck}
        title="ჯერ არაფერი არ არის ჩაწერილი"
        description="პირველი პრაქტიკის შემდეგ გამოჩნდება ხშირი შეცდომების ჩამონათვალი"
      />
    </div>
  );
}

function TrendEmptyIllustration() {
  return (
    <div className="relative overflow-hidden rounded-xl border border-dashed border-primary/25 bg-gradient-to-br from-sky-500/[0.05] via-white to-primary/[0.04] px-4 py-5 dark:via-surface-container">
      <svg
        viewBox="0 0 320 120"
        className="h-32 w-full text-primary/30"
        aria-hidden
      >
        <line
          x1="24"
          y1="96"
          x2="296"
          y2="96"
          stroke="currentColor"
          strokeWidth="1"
          opacity="0.35"
        />
        <polyline
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="6 8"
          points="24,88 72,64 120,72 168,40 216,48 264,28 296,36"
        />
        {[
          [24, 88],
          [72, 64],
          [120, 72],
          [168, 40],
          [216, 48],
          [264, 28],
          [296, 36],
        ].map(([cx, cy], index) => (
          <circle
            key={index}
            cx={cx}
            cy={cy}
            r="4"
            fill="currentColor"
            opacity={0.25 + index * 0.08}
          />
        ))}
      </svg>
      <EmptyHintCard
        icon={LineChartIcon}
        title="პრაქტიკები ჯერ არ გაქვს"
        description="სესიების დაწყების შემდეგ აქ დაინახავ პროგრესის ხაზს"
      />
    </div>
  );
}

function ReadinessEmptyGauge() {
  return (
    <div className="flex flex-col items-center">
      <div className="relative flex size-44 items-center justify-center">
        <svg className="size-full -rotate-90" viewBox="0 0 120 120" aria-hidden>
          <circle
            cx="60"
            cy="60"
            r="48"
            fill="none"
            stroke="currentColor"
            className="text-slate-200 dark:text-white/10"
            strokeWidth="10"
          />
          <circle
            cx="60"
            cy="60"
            r="48"
            fill="none"
            stroke="currentColor"
            className="text-primary/35"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray="75 226"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <div className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Sparkles className="size-4" />
          </div>
          <span className="mt-2 text-2xl font-bold tabular-nums text-muted-foreground">
            —
          </span>
        </div>
      </div>
      <p className="mt-3 max-w-[200px] text-center text-xs leading-relaxed text-muted-foreground">
        გამოცდის მზადყოფნა გამოითვლება პრაქტიკებისა და შეცდომების საფუძველზე
      </p>
    </div>
  );
}

function EmptyHintCard({
  icon: Icon,
  title,
  description,
}: {
  icon: typeof Route;
  title: string;
  description: string;
}) {
  return (
    <div className="mt-4 flex items-start gap-3 rounded-xl border border-white/60 bg-white/90 px-3.5 py-3 shadow-sm dark:border-white/10 dark:bg-surface-container/90">
      <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <Icon className="size-4" />
      </div>
      <div className="min-w-0">
        <p className="text-sm font-medium text-foreground">{title}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
          {description}
        </p>
      </div>
    </div>
  );
}

function AnalyticsOnboardingStrip() {
  const steps = [
    {
      icon: Route,
      step: "01",
      title: "პრაქტიკა",
      text: "ინსტრუქტორთან ჩაწერილი სესია",
    },
    {
      icon: TrendingUp,
      step: "02",
      title: "ანალიზი",
      text: "ავტომატური სტატისტიკა და ტრენდი",
    },
    {
      icon: ShieldCheck,
      step: "03",
      title: "მზადყოფნა",
      text: "გამოცდისთვის მისაღწევი პროგნოზი",
    },
  ] as const;

  return (
    <div className="mb-5 grid gap-3 sm:grid-cols-3">
      {steps.map(({ icon: Icon, step, title, text }) => (
        <div
          key={step}
          className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white/90 px-4 py-4 shadow-sm dark:border-white/10 dark:bg-surface-container/80"
        >
          <span className="text-[10px] font-bold tracking-widest text-primary/70">
            {step}
          </span>
          <div className="mt-2 flex items-start gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Icon className="size-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">{title}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{text}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function UserProfileMetaBadge({
  icon: Icon,
  label,
  href,
  dimmed,
}: {
  icon: typeof Mail;
  label: string;
  href?: string;
  dimmed?: boolean;
}) {
  const className = cn(
    "inline-flex max-w-full items-center gap-1.5 rounded-lg bg-surface-container px-3 py-1.5 text-sm",
    dimmed ? "text-on-surface-variant" : "text-on-surface",
  );
  const inner = (
    <>
      <Icon className="size-4 shrink-0 text-primary" aria-hidden />
      <span className="truncate">{label}</span>
    </>
  );
  if (href) {
    return (
      <a href={href} className={cn(className, "transition-colors hover:bg-surface-container-high")}>
        {inner}
      </a>
    );
  }
  return <span className={className}>{inner}</span>;
}

function LinkedInstructorCard({
  instructor,
}: {
  instructor: {
    id: string;
    fullName: string;
    email: string;
  };
}) {
  const profileHref = `/instructors/${instructor.id}`;
  const messagesHref = `/messages?with=${encodeURIComponent(instructor.id)}`;
  const reviewHref = `${profileHref}#instructor-reviews`;

  return (
    <div className="rounded-xl border border-primary/15 bg-primary/8 p-4">
      <p className="text-xs font-medium text-muted-foreground">შენი ინსტრუქტორი</p>
      <Link
        href={profileHref}
        className="mt-2 block font-semibold text-foreground transition-colors hover:text-primary"
      >
        {instructor.fullName}
      </Link>
      <p className="mt-1 text-xs text-muted-foreground">{instructor.email}</p>
      <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-10 w-full rounded-xl border-slate-200/90 bg-white/80 text-xs font-semibold shadow-sm dark:border-white/12 dark:bg-surface-container"
          render={<Link href={profileHref} />}
        >
          <UserRoundIcon className="size-3.5" />
          პროფილი
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-10 w-full rounded-xl border-slate-200/90 bg-white/80 text-xs font-semibold shadow-sm dark:border-white/12 dark:bg-surface-container"
          render={<Link href={messagesHref} />}
        >
          <MessageSquare className="size-3.5" />
          შეტყობინება
        </Button>
        <Button
          type="button"
          size="sm"
          className="h-10 w-full rounded-xl text-xs font-semibold shadow-md shadow-primary/15"
          render={<Link href={reviewHref} />}
        >
          <Star className="size-3.5" />
          შეფასება
        </Button>
      </div>
    </div>
  );
}

type UserProfileViewProps = {
  userId: string;
  fullName: string;
  email: string;
  avatarUrl?: string | null;
  bio?: string | null;
  phone?: string | null;
  city?: string | null;
  createdAt?: string;
};

export function UserProfileView({
  userId,
  fullName,
  email,
  avatarUrl: initialAvatarUrl = null,
  bio = null,
  phone = null,
  city = null,
  createdAt,
}: UserProfileViewProps) {
  const initials = userInitials({ fullName, email });
  const { data: overview } = useStudentPracticeOverview(userId);
  const studentSessions = overview?.sessions ?? [];
  const practiceStats = overview?.stats;
  const { data: instructorGroup } = useGetInstructorGroup();
  const { mutate: joinInstructorGroup, isPending: isJoiningGroup } =
    useJoinInstructorGroup();
  const categoryChartData = useMemo(
    () =>
      (overview?.categories ?? []).slice(0, 6).map((item) => ({
        label: `${item.icon} ${item.label}`,
        count: item.count,
      })),
    [overview?.categories],
  );

  const trendChartData = useMemo(
    () =>
      [...(overview?.trend ?? [])].reverse().map((item, index) => ({
        label: `${index + 1}`,
        date: formatShortDate(item.startedAt),
        mistakeCount: item.mistakeCount,
        routeTitle: item.routeTitle,
      })),
    [overview?.trend],
  );

  const readinessDonutData = useMemo(() => {
    const readiness = practiceStats?.readiness ?? 0;
    if (readiness <= 0) {
      return [
        { name: "value", value: 0, fill: "var(--color-value)" },
        { name: "rest", value: 100, fill: "var(--color-rest)" },
      ];
    }
    return [
      { name: "value", value: readiness, fill: "var(--color-value)" },
      { name: "rest", value: Math.max(0, 100 - readiness), fill: "var(--color-rest)" },
    ];
  }, [practiceStats?.readiness]);

  const hoursProgress = Math.min(
    100,
    Math.round(((practiceStats?.totalHours ?? 0) / HOURS_GOAL) * 100),
  );
  const hasAnalytics =
    categoryChartData.length > 0 ||
    trendChartData.length > 0 ||
    (practiceStats?.completedCount ?? 0) > 0;
  const [avatarUrl, setAvatarUrl] = useState<string | null>(initialAvatarUrl);
  const [isGroupOpen, setIsGroupOpen] = useState(false);
  const [instructorCode, setInstructorCode] = useState("");
  const [detailsDraft, setDetailsDraft] = useState({
    bio: bio ?? "",
    phone: phone ?? "",
    city: city ?? "",
  });
  const { mutate: updateProfile, isPending: isSavingDetails } =
    useUpdateProfile();
  const { mutate: uploadAvatar, isPending: isUploadingAvatar } =
    useUploadProfileAvatar();
  const { mutate: removeAvatar, isPending: isRemovingAvatar } =
    useRemoveProfileAvatar();
  const hasDetailsChanges =
    detailsDraft.bio !== (bio ?? "") ||
    detailsDraft.phone !== (phone ?? "") ||
    detailsDraft.city !== (city ?? "");
  const createdAtLabel = createdAt
    ? new Date(createdAt).toLocaleDateString("ka-GE", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : null;

  const handleAvatarChange = ({ file, previewUrl }: ImageUploadChangePayload) => {
    setAvatarUrl(previewUrl);
    uploadAvatar(file, {
      onSuccess: (profile) => setAvatarUrl(profile.avatarUrl),
      onError: () => setAvatarUrl(initialAvatarUrl),
    });
  };

  const handleAvatarClear = () => {
    removeAvatar(undefined, {
      onSuccess: () => setAvatarUrl(null),
      onError: () => setAvatarUrl(initialAvatarUrl),
    });
  };

  const saveDetails = () => {
    updateProfile(detailsDraft);
  };

  useEffect(() => {
    const scrollToHashTarget = () => {
      const id = window.location.hash.replace(/^#/, "");
      if (!id) return;
      requestAnimationFrame(() => {
        const el = document.getElementById(id);
        el?.scrollIntoView({ behavior: "smooth", block: "start" });
        if (id === "profile-instructor-group") {
          setIsGroupOpen(true);
        }
        if (id === "profile-phone" || id === "profile-city") {
          const input = document.getElementById(id);
          input?.focus({ preventScroll: true });
        }
      });
    };

    scrollToHashTarget();
    window.addEventListener("hashchange", scrollToHashTarget);
    return () => window.removeEventListener("hashchange", scrollToHashTarget);
  }, []);

  const phoneDisplay = phone?.trim() || null;
  const cityDisplay = city?.trim() || null;
  const heroTagline =
    detailsDraft.bio.trim() ||
    bio?.trim() ||
    "შეავსე პროფილი — დაამატე ბიო, ქალაქი და საკონტაქტო ინფორმაცია.";

  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col">
      <div className="mx-auto flex w-full max-w-container flex-col gap-6 px-4 py-8 sm:px-6 lg:py-10">
        <section
          id="profile-user-hero"
          className="relative overflow-hidden rounded-2xl bg-surface-container-low p-6 shadow-xl sm:p-8"
        >
          <div className="pointer-events-none absolute -top-24 -right-24 size-96 rounded-full bg-primary/10 blur-3xl" />
          <div className="pointer-events-none absolute right-1/3 -bottom-20 size-80 rounded-full bg-primary-container/10 blur-3xl" />

          <div className="relative z-10 flex min-w-0 flex-col gap-8 md:flex-row md:items-start">
            <div
              id="profile-user-avatar"
              className="relative mx-auto shrink-0 scroll-mt-24 md:mx-0"
            >
              <div className="relative size-36 rounded-2xl bg-linear-to-br from-primary via-primary-container/80 to-primary/40 p-[3px] shadow-xl shadow-primary/20 sm:size-40">
                <div className="relative size-full overflow-hidden rounded-[calc(1rem-2px)] bg-surface-container-highest ring-1 ring-white/10">
                  <ImageUpload
                    variant="avatar"
                    avatarLayout="profile"
                    placeholderInitials={initials}
                    value={avatarUrl}
                    className="size-full gap-0"
                    previewClassName="size-full max-w-none min-h-full rounded-[calc(1rem-2px)] border-0 aspect-auto"
                    disabled={isUploadingAvatar || isRemovingAvatar}
                    onChange={handleAvatarChange}
                    onClear={handleAvatarClear}
                  />
                  {isUploadingAvatar || isRemovingAvatar ? (
                    <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-surface-container-lowest/60 backdrop-blur-sm">
                      <Loading size={32} />
                    </div>
                  ) : null}
                </div>
                {!avatarUrl ? (
                  <span
                    aria-hidden
                    className="pointer-events-none absolute -right-1 -bottom-1 z-10 flex size-10 items-center justify-center rounded-full bg-primary text-on-primary shadow-lg ring-4 ring-surface-container-low"
                  >
                    <Camera className="size-4" />
                  </span>
                ) : null}
              </div>
            </div>

            <div className="min-w-0 flex-1 space-y-4 text-center md:text-left">
              <div className="flex flex-col items-center gap-3 md:items-start">
                <div className="flex flex-wrap items-center justify-center gap-2 md:justify-start">
                  <h1 className="min-w-0 break-words text-3xl font-extrabold tracking-tight text-on-surface md:text-4xl">
                    {fullName}
                  </h1>
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary-container/20 px-3 py-1 text-xs font-semibold text-primary">
                    <BadgeCheck className="size-4" />
                    მომხმარებელი
                  </span>
                </div>
                <p className="max-w-2xl text-base leading-relaxed text-on-surface-variant">
                  {heroTagline}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 md:justify-start">
                <UserProfileMetaBadge
                  icon={Mail}
                  label={email}
                  href={`mailto:${email}`}
                />
                {phoneDisplay ? (
                  <UserProfileMetaBadge
                    icon={Phone}
                    label={phoneDisplay}
                    href={`tel:${phoneDisplay.replace(/\s/g, "")}`}
                  />
                ) : (
                  <Link
                    href="#profile-phone"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-surface-container px-3 py-1.5 text-sm text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-primary"
                  >
                    <Phone className="size-4 shrink-0 text-primary" aria-hidden />
                    დაამატე ტელეფონი
                  </Link>
                )}
                {cityDisplay ? (
                  <UserProfileMetaBadge icon={MapPin} label={cityDisplay} />
                ) : (
                  <Link
                    href="#profile-city"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-surface-container px-3 py-1.5 text-sm text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-primary"
                  >
                    <MapPin className="size-4 shrink-0 text-primary" aria-hidden />
                    დაამატე ქალაქი
                  </Link>
                )}
                {createdAtLabel ? (
                  <UserProfileMetaBadge
                    icon={CalendarDays}
                    label={`რეგისტრაცია · ${createdAtLabel}`}
                  />
                ) : null}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 pt-1 md:justify-start">
                <Link
                  href="#profile-personal-info"
                  className={cn(
                    "inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold",
                    "border border-primary/35 bg-primary/10 text-primary",
                    "transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground",
                  )}
                >
                  <Pencil className="size-4 shrink-0" aria-hidden />
                  პროფილის შევსება
                </Link>
                <Link
                  href="#profile-instructor-group"
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-white/10 bg-surface-container px-4 text-sm font-semibold text-on-surface transition-colors hover:border-primary/30 hover:text-primary"
                >
                  <KeyRound className="size-4 shrink-0" aria-hidden />
                  ინსტრუქტორის კოდი
                </Link>
                <Link
                  href="/profile/settings"
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-white/10 bg-surface-container px-4 text-sm font-semibold text-on-surface transition-colors hover:border-primary/30 hover:text-primary"
                >
                  <Settings className="size-4 shrink-0" aria-hidden />
                  ანგარიშის მართვა
                </Link>
              </div>
            </div>
          </div>
        </section>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              label: "გავლილი სიმულაციები",
              value:
                (practiceStats?.completedCount ?? 0) > 0
                  ? String(practiceStats?.completedCount)
                  : "—",
              hint:
                (practiceStats?.completedCount ?? 0) > 0
                  ? "დასრულებული პრაქტიკები"
                  : "ისტორია მალე გამოჩნდება",
              icon: Route,
            },
            {
              label: "გამოცდის მზადყოფნა",
              value:
                practiceStats?.readiness != null
                  ? `${practiceStats.readiness}%`
                  : "—",
              hint:
                practiceStats?.readiness != null
                  ? "სესიებისა და შეცდომების მიხედვით"
                  : "მონაცემი ჯერ არ არის",
              icon: ShieldCheck,
            },
            {
              label: "საათები საჭესთან",
              value:
                (practiceStats?.totalHours ?? 0) > 0
                  ? `${practiceStats?.totalHours.toFixed(1)} საათი`
                  : "—",
              hint: `მიზანი: ${HOURS_GOAL} საათი`,
              icon: Clock3,
            },
            {
              label: "საშუალო შეცდომა",
              value:
                practiceStats?.averageMistakes != null
                  ? String(practiceStats.averageMistakes)
                  : "—",
              hint:
                (practiceStats?.totalMistakes ?? 0) > 0
                  ? `სულ ${practiceStats?.totalMistakes} შეცდომა`
                  : "შედეგები მალე გამოჩნდება",
              icon: ClipboardCheck,
            },
          ].map((stat) => {
            const Icon = stat.icon;
            const isEmpty = stat.value === "—";
            return (
              <div
                key={stat.label}
                className={cn(
                  "flex min-h-36 flex-col justify-between rounded-2xl border p-5 shadow-sm backdrop-blur-sm",
                  isEmpty
                    ? "border-dashed border-slate-300/90 bg-gradient-to-br from-white to-slate-50/90 dark:border-white/15 dark:from-surface-low dark:to-surface-container/40"
                    : "border-slate-200/80 bg-white/95 dark:border-white/10 dark:bg-surface-low/90",
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="text-sm font-medium text-muted-foreground">
                    {stat.label}
                  </span>
                  <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Icon className="size-4" />
                  </span>
                </div>
                <div>
                  <p
                    className={cn(
                      "text-3xl font-bold leading-none tracking-tight",
                      isEmpty ? "text-muted-foreground/70" : "text-foreground",
                    )}
                  >
                    {stat.value}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                    {stat.hint}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <section className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-gradient-to-br from-white via-slate-50/80 to-primary/[0.07] p-5 shadow-lg shadow-slate-900/[0.04] sm:p-6 dark:border-white/10 dark:from-surface-low dark:via-surface-low dark:to-primary/[0.08]">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-20 top-0 size-56 rounded-full bg-primary/10 blur-3xl"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-16 left-0 size-40 rounded-full bg-sky-400/10 blur-3xl"
          />

          <div className="relative mb-5 flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-xl">
              <p className="flex items-center gap-2 text-xs font-semibold tracking-[0.18em] text-primary uppercase">
                <BarChart3 className="size-3.5" />
                სწავლის ანალიტიკა
              </p>
              <h2 className="mt-1 text-lg font-semibold text-foreground sm:text-xl">
                პროგრესი და შეცდომების სურათი
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                დასრულებული პრაქტიკების მიხედვით — განახლდება თითოეული სესიის
                შემდეგ.
              </p>
            </div>
            <div className="flex min-w-[160px] flex-col gap-2 rounded-2xl border border-slate-200/80 bg-white/90 px-4 py-3.5 shadow-sm dark:border-white/10 dark:bg-surface-container/90">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                საათების მიზანი
              </span>
              <HoursProgressBar progress={hoursProgress} />
              <span className="text-xs font-medium tabular-nums text-foreground">
                {(practiceStats?.totalHours ?? 0).toFixed(1)} / {HOURS_GOAL} საათი
              </span>
            </div>
          </div>

          {!hasAnalytics ? <AnalyticsOnboardingStrip /> : null}

          <div className="relative grid gap-4 lg:grid-cols-12">
            <AnalyticsPanel
              title="ხშირი შეცდომები"
              subtitle="რომელი კატეგორია გიჭირს ყველაზე მეტად"
              className="lg:col-span-5"
            >
              {categoryChartData.length === 0 ? (
                <MistakesEmptyIllustration />
              ) : (
                <ChartContainer
                  config={categoryChartConfig}
                  className="aspect-[4/3] w-full"
                >
                  <BarChart
                    data={categoryChartData}
                    layout="vertical"
                    margin={{ left: 4, right: 12, top: 4, bottom: 4 }}
                  >
                    <CartesianGrid horizontal={false} strokeDasharray="3 3" />
                    <XAxis type="number" allowDecimals={false} />
                    <YAxis
                      dataKey="label"
                      type="category"
                      width={108}
                      tickLine={false}
                      axisLine={false}
                    />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar
                      dataKey="count"
                      fill="var(--color-count)"
                      radius={[0, 6, 6, 0]}
                    />
                  </BarChart>
                </ChartContainer>
              )}
            </AnalyticsPanel>

            <AnalyticsPanel
              title="შეცდომები სესიიდან სესიამდე"
              subtitle="იყო თუ არა ნაკლები შეცდომა ბოლო სესიებში"
              className="lg:col-span-5"
            >
              {trendChartData.length === 0 ? (
                <TrendEmptyIllustration />
              ) : (
                <ChartContainer
                  config={trendChartConfig}
                  className="aspect-[4/3] w-full"
                >
                  <LineChart
                    data={trendChartData}
                    margin={{ left: 0, right: 8, top: 8, bottom: 0 }}
                  >
                    <CartesianGrid vertical={false} strokeDasharray="3 3" />
                    <XAxis dataKey="date" tickLine={false} axisLine={false} />
                    <YAxis allowDecimals={false} width={28} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Line
                      type="monotone"
                      dataKey="mistakeCount"
                      stroke="var(--color-mistakeCount)"
                      strokeWidth={2.5}
                      dot={{ r: 4 }}
                    />
                  </LineChart>
                </ChartContainer>
              )}
            </AnalyticsPanel>

            <AnalyticsPanel
              title="მზადყოფნა"
              subtitle="გამოცდისთვის მზადყოფნის შეფასება"
              className="lg:col-span-2"
            >
              {practiceStats?.readiness == null || practiceStats.readiness <= 0 ? (
                <ReadinessEmptyGauge />
              ) : (
                <div className="flex flex-col items-center">
                  <ChartContainer
                    config={readinessChartConfig}
                    className="aspect-square w-full max-w-[180px]"
                  >
                    <PieChart>
                      <ChartTooltip content={<ChartTooltipContent hideLabel />} />
                      <Pie
                        data={readinessDonutData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={52}
                        outerRadius={72}
                        strokeWidth={0}
                      >
                        {readinessDonutData.map((entry) => (
                          <Cell key={entry.name} fill={entry.fill} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ChartContainer>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">
                    {practiceStats.readiness}%
                  </p>
                </div>
              )}
            </AnalyticsPanel>
          </div>
        </section>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Main info — only live fields */}
          <div className="lg:col-span-7">
            <div
              id="profile-personal-info"
              className="scroll-mt-24 rounded-2xl border border-slate-200/80 bg-surface-low/95 p-6 shadow-lg shadow-slate-900/[0.04] sm:p-8"
            >
              <div className="mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-4">
                <h2 className="text-lg font-semibold text-foreground">
                  პირადი ინფორმაცია
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="space-y-2 sm:col-span-2">
                  <label
                    htmlFor="profile-full-name"
                    className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                  >
                    სრული სახელი
                  </label>
                  <Input
                    id="profile-full-name"
                    readOnly
                    value={fullName}
                    className={profileInputClass}
                  />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <label
                    htmlFor="profile-email"
                    className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                  >
                    ელ-ფოსტა
                  </label>
                  <Input
                    id="profile-email"
                    readOnly
                    type="email"
                    value={email}
                    className={profileInputClass}
                  />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <label
                    htmlFor="profile-bio"
                    className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                  >
                    ბიო
                  </label>
                  <Textarea
                    id="profile-bio"
                    value={detailsDraft.bio}
                    onChange={(event) =>
                      setDetailsDraft((draft) => ({
                        ...draft,
                        bio: event.target.value,
                      }))
                    }
                    placeholder="მოკლედ აღწერე შენს შესახებ..."
                    className={profileTextareaClass}
                  />
                </div>
                {[
                  {
                    key: "phone" as const,
                    label: "ტელეფონი",
                    id: "profile-phone",
                    placeholder: "+995 5XX XXX XXX",
                    type: "tel" as const,
                  },
                  {
                    key: "city" as const,
                    label: "ქალაქი",
                    id: "profile-city",
                    placeholder: "მაგ. თბილისი",
                    type: "text" as const,
                  },
                ].map(({ key, label, id, placeholder, type }) => (
                  <div className="space-y-2" key={key}>
                    <label
                      htmlFor={id}
                      className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                    >
                      {label}
                    </label>
                    <Input
                      id={id}
                      type={type}
                      value={detailsDraft[key]}
                      placeholder={placeholder}
                      onChange={(event) =>
                        setDetailsDraft((draft) => ({
                          ...draft,
                          [key]: event.target.value,
                        }))
                      }
                      className={profileInputClass}
                    />
                  </div>
                ))}
              </div>

              {hasDetailsChanges ? (
                <Button
                  type="button"
                  className="mt-6 rounded-xl shadow-lg shadow-primary/10"
                  disabled={isSavingDetails}
                  onClick={saveDetails}
                >
                  <Check className="size-4" />
                  {isSavingDetails ? "ინახება..." : "დეტალების შენახვა"}
                </Button>
              ) : null}
            </div>
          </div>

          {/* Side panel */}
          <div className="flex flex-col gap-4 lg:col-span-5">
            <div className="rounded-2xl border border-white/5 bg-surface-low/90 p-6 shadow-xl shadow-black/5 backdrop-blur-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-semibold tracking-wider text-primary uppercase">
                  ჩემი საგამოცდო მიზანი
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-surface-container px-2.5 py-1.5 text-xs text-muted-foreground">
                  <Target className="size-3.5 text-primary" />
                  {city || "ქალაქი არ არის არჩეული"}
                </span>
              </div>
              <div className="mt-4 flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-foreground">
                    პრაქტიკული გამოცდა
                  </h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    მიზნის თარიღი ჯერ არ არის მითითებული
                  </p>
                </div>
                <div className="rounded-xl bg-primary/10 p-3 text-primary">
                  <Trophy className="size-5" />
                </div>
              </div>
            </div>
            <div id="profile-instructor-group" className="scroll-mt-24">
            <Collapsible
              open={isGroupOpen}
              onOpenChange={setIsGroupOpen}
              className="rounded-2xl border border-white/5 bg-surface-low/90 p-6 shadow-xl shadow-black/5 backdrop-blur-sm"
            >
              <CollapsibleTrigger className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl text-left transition-colors hover:text-primary">
                <span className="flex items-center gap-2">
                  <KeyRound className="size-4 text-primary" />
                  <span className="text-base font-semibold text-foreground">
                    ინსტრუქტორის ჯგუფი
                  </span>
                </span>
                <ChevronDown
                  className={cn(
                    "size-4 text-muted-foreground transition-transform",
                    isGroupOpen && "rotate-180",
                  )}
                />
              </CollapsibleTrigger>
              <CollapsibleContent className="pt-4 text-sm">
                {instructorGroup?.instructor ? (
                  <LinkedInstructorCard instructor={instructorGroup.instructor} />
                ) : (
                  <div className="space-y-3">
                    <p className="text-sm leading-5 text-muted-foreground">
                      თუ ინსტრუქტორმა კოდი გამოგიგზავნა, შეიყვანე აქ და მის
                      ჯგუფს შეუერთდები. კოდი 8 ასო-რიცხვია — დააკოპირე
                      ინსტრუქტორის პროფილიდან (0 და O, D არ აერიოს).
                    </p>
                    <div className="flex gap-2">
                      <Input
                        value={instructorCode}
                        onChange={(event) =>
                          setInstructorCode(event.target.value.toUpperCase())
                        }
                        placeholder="მაგ. CDAA5FCD"
                        className="h-11 rounded-xl border-white/10 bg-surface-container/80 font-mono uppercase tracking-widest transition-colors focus:border-primary/50"
                        maxLength={8}
                        autoComplete="off"
                        spellCheck={false}
                      />
                      <Button
                        type="button"
                        disabled={!instructorCode.trim() || isJoiningGroup}
                        onClick={() =>
                          joinInstructorGroup(instructorCode.trim())
                        }
                        className="shrink-0 cursor-pointer rounded-xl shadow-lg shadow-primary/10 transition-transform hover:-translate-y-0.5"
                      >
                        {isJoiningGroup ? "მოწმდება..." : "დადასტურება"}
                      </Button>
                    </div>
                  </div>
                )}
              </CollapsibleContent>
            </Collapsible>
            </div>
            <div className="rounded-2xl border border-white/5 bg-surface-low/90 p-6 shadow-xl shadow-black/5 backdrop-blur-sm">
              <h3 className="text-base font-semibold text-foreground">
                ბოლო პრაქტიკები
              </h3>
              {studentSessions.filter((session) => session.endedAt).length ===
              0 ? (
                <p className="mt-3 text-sm text-muted-foreground">
                  ინსტრუქტორის მიერ ჩაწერილი პრაქტიკები აქ გამოჩნდება.
                </p>
              ) : (
                <ul className="mt-4 space-y-2">
                  {studentSessions
                    .filter((session) => session.endedAt)
                    .slice(0, 6)
                    .map((session) => {
                    let dateLabel = session.startedAt;
                    try {
                      dateLabel = new Intl.DateTimeFormat("ka-GE", {
                        day: "2-digit",
                        month: "short",
                      }).format(new Date(session.startedAt));
                    } catch {
                      // keep raw
                    }
                    return (
                      <li key={session.id}>
                        <Link
                          href={`/practice/${session.id}/summary`}
                          className="flex items-center justify-between gap-3 rounded-xl bg-surface-container px-3 py-2.5 transition-colors hover:bg-primary/10"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-foreground">
                              {session.route.title}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {dateLabel}
                            </p>
                          </div>
                          <span className="shrink-0 rounded-lg bg-primary/12 px-2 py-1 text-xs font-semibold text-primary">
                            {session._count.mistakes} შეცდომა
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
            <ProfileAccountSettingsCard />

            <Button
              render={<Link href="/" />}
              variant="outline"
              className={cn(
                "w-full rounded-xl border-white/10 transition-colors hover:border-primary/40 hover:bg-surface-container",
              )}
            >
              <Home className="size-4" />
              მთავარი გვერდი
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
