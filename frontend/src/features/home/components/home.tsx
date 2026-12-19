"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { BadgeCheck, PlayCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useGetMe } from "@/features/auth/login/hooks/login";
import { FeaturedInstructorsSection } from "@/features/home/components/featured-instructors-section";
import { HomeJourneySection } from "@/features/home/components/home-journey-section";
import { MobileSection } from "@/features/home/components/mobile-section";
import { NavigationDemoPlayer } from "@/features/home/components/navigation-demo-player";
import { HomePricingSection } from "@/features/home/components/home-pricing-section";
import { PrecisionFeatures } from "@/features/home/components/precision-features";
import { isAppUser } from "@/lib/auth-paths";
import { appHomeForUser } from "@/lib/auth-paths";

const HERO_IMAGE = "/hero-city-exam-nav.jpg";

export function Home() {
  const router = useRouter();
  const { data: me, isSuccess } = useGetMe();
  const [trailerOpen, setTrailerOpen] = useState(false);
  const t = useTranslations("home");

  useEffect(() => {
    if (isSuccess && me && !isAppUser(me)) {
      router.replace(appHomeForUser(me));
    }
  }, [isSuccess, me, router]);

  return (
    <>
      <section
        id="overview"
        className="hero-gradient relative flex min-h-[921px] items-center justify-center overflow-hidden px-4 py-16"
      >
        <div className="relative z-10 mx-auto grid max-w-container grid-cols-1 items-center gap-12 lg:grid-cols-2">
          <div className="space-y-6 text-center lg:text-left">
            <Badge
              variant="outline"
              className="h-auto gap-2 rounded-full border-primary/20 bg-primary/10 px-4 py-1 text-primary tracking-widest uppercase"
            >
              <BadgeCheck className="size-4!" />
              {t("heroBadge")}
            </Badge>

            <h1 className="text-glow text-4xl leading-tight font-extrabold tracking-tighter md:text-5xl lg:text-[48px] lg:leading-[56px]">
              {t("heroTitle")}{" "}
              <span className="text-primary">{t("heroTitleAccent")}</span>
            </h1>

            <p className="mx-auto max-w-xl text-lg leading-7 text-muted-foreground lg:mx-0">
              {t("heroLead")}
            </p>

            <div className="flex flex-col items-center justify-center gap-4 pt-4 sm:flex-row lg:justify-start">
              <Button
                size="lg"
                className="h-12 rounded-xl px-12 text-sm shadow-xl shadow-primary/20 transition-all duration-300 hover:scale-[1.02] hover:bg-primary-container"
                onClick={() => router.push("/register")}
              >
                {t("ctaStart")}
              </Button>
              <Dialog open={trailerOpen} onOpenChange={setTrailerOpen}>
                <DialogTrigger
                  render={
                    <Button
                      size="lg"
                      variant="outline"
                      className="glass h-12 rounded-xl border-white/10 px-12 text-sm text-foreground hover:bg-white/5"
                    />
                  }
                >
                  <PlayCircle data-icon="inline-start" />
                  {t("ctaDemo")}
                </DialogTrigger>
                <DialogContent
                  overlayClassName="bg-black/70 supports-backdrop-filter:backdrop-blur-sm"
                  className="w-[calc(100%-1rem)] gap-0 overflow-hidden border-0 bg-surface p-0 ring-1 ring-white/10 sm:max-w-4xl"
                >
                  <DialogHeader className="gap-1 px-5 pt-5 pr-12 pb-3 sm:px-6">
                    <DialogTitle className="text-lg sm:text-xl">
                      {t("demoTitle")}
                    </DialogTitle>
                    <DialogDescription className="text-sm sm:text-base">
                      {t("demoDescription")}
                    </DialogDescription>
                  </DialogHeader>
                  <NavigationDemoPlayer
                    key={trailerOpen ? "demo-on" : "demo-off"}
                    active={trailerOpen}
                  />
                </DialogContent>
              </Dialog>
            </div>
          </div>

          <div className="group relative">
            <div className="absolute -inset-4 rounded-[2rem] bg-primary/20 blur-3xl transition-all duration-500 group-hover:bg-primary/30" />
            <div className="glass relative aspect-video overflow-hidden rounded-[2rem] p-1 shadow-2xl ring-1 ring-white/10 transition-transform duration-500 group-hover:-translate-y-1">
              <Image
                src={HERO_IMAGE}
                alt={t("heroImageAlt")}
                width={960}
                height={540}
                priority
                className="h-full w-full rounded-[1.8rem] object-cover"
              />
              <div className="absolute inset-0 flex items-end bg-gradient-to-t from-surface/90 via-surface/20 to-transparent p-6">
                <div className="flex flex-col">
                  <span className="text-xs font-semibold tracking-wide text-primary uppercase">
                    {t("heroActiveSession")}
                  </span>
                  <span className="text-xl font-semibold">
                    {t("heroNavTitle")}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <FeaturedInstructorsSection />

      <HomeJourneySection />

      <MobileSection />

      {false && (
      <section className="border-y border-white/5 bg-surface-low/30 py-8 backdrop-blur-sm">
        <div className="mx-auto max-w-container px-6">
          <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
            {[].map((stat: { value: string; label: string }) => (
              <div key={stat.label} className="space-y-1 text-center">
                <h3 className="text-3xl font-extrabold text-primary md:text-[30px] md:leading-[38px]">
                  {stat.value}
                </h3>
                <p className="text-sm font-medium tracking-wide text-muted-foreground">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
      )}

      <PrecisionFeatures />

      <HomePricingSection />

      <section className="px-4 py-12 md:py-16">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-2xl font-extrabold tracking-tight md:text-3xl">
            მზად ხარ ახალი გამოწვევებისთვის?
          </h2>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground md:text-base">
            შეუერთდი ინსტრუქტორებს და დაიწყე მომზადება ქალაქის გამოცდისთვის.
          </p>
          <Button
            size="lg"
            className="mt-6 h-11 rounded-xl px-8 text-sm font-semibold shadow-lg shadow-primary/25 transition-all hover:scale-[1.02] hover:bg-primary-container"
            onClick={() => router.push("/register")}
          >
            დაიწყე დღესვე
          </Button>
        </div>
      </section>
    </>
  );
}
