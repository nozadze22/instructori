import fs from "node:fs";
import path from "node:path";

const src = path.join(
  process.cwd(),
  "src/features/profile/components/user-profile-view.tsx",
);
const lines = fs.readFileSync(src, "utf8").split(/\r?\n/);

const widgetStart = 88; // formatShortDate
const widgetEnd = 354; // end AnalyticsOnboardingStrip
const sectionStart = 815; // analytics section opening
const sectionEnd = 958; // end analytics section

const widgetHeader = `"use client";

import type { ReactNode } from "react";
import {
  ClipboardCheck,
  LineChart as LineChartIcon,
  Route,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";

`;

let widgetBody = lines.slice(widgetStart, widgetEnd).join("\n");
for (const name of [
  "formatShortDate",
  "HoursProgressBar",
  "AnalyticsPanel",
  "MistakesEmptyIllustration",
  "TrendEmptyIllustration",
  "ReadinessEmptyGauge",
  "EmptyHintCard",
  "AnalyticsOnboardingStrip",
]) {
  widgetBody = widgetBody.replace(
    `function ${name}(`,
    `export function ${name}(`,
  );
}

const widgetsOut = path.join(
  process.cwd(),
  "src/features/profile/components/user-profile/user-profile-analytics-widgets.tsx",
);
fs.writeFileSync(widgetsOut, widgetHeader + widgetBody, "utf8");

const sectionHeader = `"use client";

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
`;

let sectionBody = lines.slice(sectionStart, sectionEnd).join("\n");
// indent section body - it's already indented with 8 spaces, wrap in function return (
sectionBody = sectionBody.replace(/^        /gm, "    ");

const sectionFooter = `
  );
}
`;

const sectionOut = path.join(
  process.cwd(),
  "src/features/profile/components/user-profile/user-profile-learning-analytics-section.tsx",
);
fs.writeFileSync(sectionOut, sectionHeader + sectionBody + sectionFooter, "utf8");

console.log("wrote", widgetsOut, sectionOut);