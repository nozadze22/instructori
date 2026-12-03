"use client";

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
import { BarChart3 } from "lucide-react";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { HOURS_GOAL } from "@/features/profile/components/user-profile/user-profile-styles";
import {
  AnalyticsOnboardingStrip,
  AnalyticsPanel,
  HoursProgressBar,
  MistakesEmptyIllustration,
  ReadinessEmptyGauge,
  TrendEmptyIllustration,
} from "@/features/profile/components/user-profile/user-profile-analytics-widgets";

export const categoryChartConfig = {
  count: { label: "შეცდომები", color: "var(--primary)" },
} satisfies ChartConfig;

export const trendChartConfig = {
  mistakeCount: { label: "შეცდომები", color: "var(--primary)" },
} satisfies ChartConfig;

export const readinessChartConfig = {
  value: { label: "პროცენტი", color: "var(--primary)" },
  rest: { label: "დარჩენილი", color: "var(--muted)" },
} satisfies ChartConfig;

type ChartRow = { label: string; count: number };
type TrendRow = {
  label: string;
  date: string;
  mistakeCount: number;
  routeTitle: string;
};
type DonutRow = { name: string; value: number; fill: string };

export function UserProfileLearningAnalyticsSection({
  practiceStats,
  categoryChartData,
  trendChartData,
  readinessDonutData,
  hoursProgress,
  hasAnalytics,
}: {
  practiceStats?: {
    totalHours?: number;
    readiness?: number | null;
  };
  categoryChartData: ChartRow[];
  trendChartData: TrendRow[];
  readinessDonutData: DonutRow[];
  hoursProgress: number;
  hasAnalytics: boolean;
}) {
  return (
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
                {practiceStats?.readiness}%
              </p>
            </div>
          )}
        </AnalyticsPanel>
      </div>
    </section>
  );
}
