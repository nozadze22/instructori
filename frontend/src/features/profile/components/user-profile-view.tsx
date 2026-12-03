"use client";

import { useEffect, useMemo, useState } from "react";

import type { ImageUploadChangePayload } from "@/components/shared/image-upload";
import { HOURS_GOAL } from "@/features/profile/components/user-profile/user-profile-styles";
import { formatShortDate } from "@/features/profile/components/user-profile/user-profile-analytics-widgets";
import { UserProfileHeroSection } from "@/features/profile/components/user-profile/user-profile-hero-section";
import { UserProfileLearningAnalyticsSection } from "@/features/profile/components/user-profile/user-profile-learning-analytics-section";
import {
  UserProfilePersonalInfoSection,
  type UserProfileDetailsDraft,
} from "@/features/profile/components/user-profile/user-profile-personal-info-section";
import { UserProfileQuizHistorySection } from "@/features/profile/components/user-profile/user-profile-quiz-history-section";
import { UserProfileSidebarSection } from "@/features/profile/components/user-profile/user-profile-sidebar-section";
import { UserProfileStatsGrid } from "@/features/profile/components/user-profile/user-profile-stats-grid";
import { useStudentPracticeOverview } from "@/features/driving-practice/hooks/driving-sessions";
import {
  useRemoveProfileAvatar,
  useGetInstructorGroup,
  useJoinInstructorGroup,
  useUpdateProfile,
  useUploadProfileAvatar,
} from "@/features/profile/hooks/profile";
import { userInitials } from "@/lib/user-display";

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
      {
        name: "rest",
        value: Math.max(0, 100 - readiness),
        fill: "var(--color-rest)",
      },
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
  const [detailsDraft, setDetailsDraft] = useState<UserProfileDetailsDraft>({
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

  const handleAvatarChange = ({
    file,
    previewUrl,
  }: ImageUploadChangePayload) => {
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
        <UserProfileHeroSection
          fullName={fullName}
          email={email}
          heroTagline={heroTagline}
          initials={initials}
          avatarUrl={avatarUrl}
          phoneDisplay={phoneDisplay}
          cityDisplay={cityDisplay}
          createdAtLabel={createdAtLabel}
          isUploadingAvatar={isUploadingAvatar}
          isRemovingAvatar={isRemovingAvatar}
          onAvatarChange={handleAvatarChange}
          onAvatarClear={handleAvatarClear}
        />

        <UserProfileStatsGrid practiceStats={practiceStats} />

        <UserProfileLearningAnalyticsSection
          practiceStats={practiceStats}
          categoryChartData={categoryChartData}
          trendChartData={trendChartData}
          readinessDonutData={readinessDonutData}
          hoursProgress={hoursProgress}
          hasAnalytics={hasAnalytics}
        />

        <UserProfileQuizHistorySection />

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-7">
            <UserProfilePersonalInfoSection
              fullName={fullName}
              email={email}
              detailsDraft={detailsDraft}
              onDetailsChange={setDetailsDraft}
              hasDetailsChanges={hasDetailsChanges}
              isSavingDetails={isSavingDetails}
              onSaveDetails={saveDetails}
            />
          </div>

          <div className="lg:col-span-5">
            <UserProfileSidebarSection
              city={city}
              instructorGroup={instructorGroup}
              isGroupOpen={isGroupOpen}
              onGroupOpenChange={setIsGroupOpen}
              instructorCode={instructorCode}
              onInstructorCodeChange={setInstructorCode}
              onJoinGroup={() => joinInstructorGroup(instructorCode.trim())}
              isJoiningGroup={isJoiningGroup}
              studentSessions={studentSessions}
            />
          </div>
        </div>
      </div>
    </div>
  );
}