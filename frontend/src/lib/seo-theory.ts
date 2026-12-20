import {
  DEFAULT_LICENSE_CATEGORY,
  LICENSE_PICKER_CATEGORY_IDS,
  type LicenseCategoryId,
} from "@/features/quizzes/license-category";
import { KVIZI_BASE_PATH, THEORY_BASE_PATH } from "@/lib/learning-paths";
import { resolveServerTheoryBaseUrl } from "@/lib/theory-api-proxy";
import { resolvePublicSiteUrl } from "@/lib/site-config";

const FETCH_TIMEOUT_MS = 8_000;
const SITEMAP_TICKET_BUDGET_MS = 25_000;

type TheoryTicketSeo = {
  number: number;
  title: string;
  description: string | null;
  questionCount: number;
  licenseCategory?: LicenseCategoryId;
};

function theoryApiUrl(path: string): string {
  const base = resolveServerTheoryBaseUrl().replace(/\/$/, "");
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${base}/api${normalized}`;
}

async function fetchTheoryJson<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function fetchTheoryTicketForSeo(
  slug: string,
  license: LicenseCategoryId = DEFAULT_LICENSE_CATEGORY,
): Promise<TheoryTicketSeo | null> {
  const number = Number(slug);
  if (!Number.isFinite(number) || number < 1) return null;
  const url = theoryApiUrl(
    `/public/tickets/${number}?license=${encodeURIComponent(license)}`,
  );
  const row = await fetchTheoryJson<{
    number: number;
    title: string;
    description: string | null;
    questionCount: number;
    licenseCategory?: LicenseCategoryId;
  }>(url);
  if (!row?.title) return null;
  return {
    number: row.number,
    title: row.title,
    description: row.description,
    questionCount: row.questionCount ?? 0,
    licenseCategory: row.licenseCategory,
  };
}

export async function fetchPracticeQuizForSeo(
  slug: string,
): Promise<TheoryTicketSeo | null> {
  const number = Number(slug);
  if (!Number.isFinite(number) || number < 1) return null;
  const url = theoryApiUrl(`/public/practice-quizzes/${number}`);
  const row = await fetchTheoryJson<{
    number: number;
    title: string;
    description: string | null;
    questionCount: number;
  }>(url);
  if (!row?.title) return null;
  return {
    number: row.number,
    title: row.title,
    description: row.description,
    questionCount: row.questionCount ?? 0,
  };
}

type TicketPagePayload = {
  items?: { number: number }[];
  total?: number;
  pageSize?: number;
  perPage?: number;
};

async function fetchTicketNumbersPage(
  license: LicenseCategoryId,
  page: number,
  perPage: number,
): Promise<number[]> {
  const params = new URLSearchParams({
    license,
    page: String(page),
    perPage: String(perPage),
  });
  const data = await fetchTheoryJson<TicketPagePayload>(
    theoryApiUrl(`/public/tickets?${params}`),
  );
  const items = data?.items ?? [];
  return items.map((row) => row.number).filter((n) => Number.isFinite(n));
}

async function fetchPracticeQuizNumbers(): Promise<number[]> {
  const rows = await fetchTheoryJson<{ number: number }[]>(
    theoryApiUrl("/public/practice-quizzes"),
  );
  if (!rows?.length) return [];
  return rows.map((row) => row.number).filter((n) => Number.isFinite(n));
}

export type TheorySitemapEntry = {
  path: string;
  priority: number;
};

async function collectTheoryTicketSitemapEntriesInner(): Promise<
  TheorySitemapEntry[]
> {
  const perPage = 48;
  const seen = new Set<string>();
  const entries: TheorySitemapEntry[] = [];

  for (const license of LICENSE_PICKER_CATEGORY_IDS) {
    for (let page = 1; page <= 30; page += 1) {
      const numbers = await fetchTicketNumbersPage(license, page, perPage);
      if (numbers.length === 0) break;
      for (const number of numbers) {
        const query =
          license === DEFAULT_LICENSE_CATEGORY
            ? ""
            : `?license=${encodeURIComponent(license)}`;
        const path = `${THEORY_BASE_PATH}/${number}${query}`;
        if (seen.has(path)) continue;
        seen.add(path);
        entries.push({ path, priority: 0.72 });
      }
      if (numbers.length < perPage) break;
    }
  }

  const practice = await fetchPracticeQuizNumbers();
  for (const number of practice) {
    entries.push({
      path: `/quizzes/${number}`,
      priority: 0.68,
    });
  }

  return entries;
}

export async function fetchTheoryPathsForSitemap(): Promise<TheorySitemapEntry[]> {
  try {
    return await Promise.race([
      collectTheoryTicketSitemapEntriesInner(),
      new Promise<TheorySitemapEntry[]>((_, reject) => {
        setTimeout(
          () => reject(new Error("theory sitemap budget exceeded")),
          SITEMAP_TICKET_BUDGET_MS,
        );
      }),
    ]);
  } catch {
    return [];
  }
}

export function theoryTicketTitleForSeo(
  ticket: TheoryTicketSeo,
  licenseLabel = "B",
): string {
  return `${ticket.number}. ${ticket.title} — თეორიის ბილეთი (${licenseLabel})`;
}

export function theoryTicketDescriptionForSeo(
  ticket: TheoryTicketSeo,
  licenseLabel = "B",
): string {
  const count = ticket.questionCount;
  const intro =
    ticket.description?.trim() ||
    `ოფიციალური თეორიის ბილეთი ${licenseLabel} კატეგორიისთვის.`;
  return `${intro} ${count} კითხვა სწავლის რეჟიმით და თავის შემოწმებით — ინსტრუქტორები.`;
}

export function practiceQuizTitleForSeo(ticket: TheoryTicketSeo): string {
  return `${ticket.title} — ქვიზი ${ticket.questionCount} კითხვა`;
}

export function practiceQuizDescriptionForSeo(ticket: TheoryTicketSeo): string {
  const intro =
    ticket.description?.trim() ||
    "პრაქტიკული გამოცდის მომზადების ქვიზი სარჩევიდან.";
  return `${intro} ონლაინ ${ticket.questionCount} კითხვა — instructorebi.com${KVIZI_BASE_PATH}.`;
}

export function buildLearningResourceJsonLd(input: {
  name: string;
  description: string;
  path: string;
  questionCount?: number;
}) {
  const site = resolvePublicSiteUrl().replace(/\/$/, "");
  const url = `${site}${input.path.startsWith("/") ? input.path : `/${input.path}`}`;
  return {
    "@context": "https://schema.org",
    "@type": "LearningResource",
    name: input.name,
    description: input.description,
    url,
    inLanguage: "ka",
    learningResourceType: "Quiz",
    educationalLevel: "beginner",
    ...(input.questionCount
      ? {
          timeRequired: `PT${Math.max(5, Math.round(input.questionCount * 0.75))}M`,
        }
      : {}),
    provider: {
      "@type": "Organization",
      name: "ინსტრუქტორი",
      url: site,
    },
  };
}

export const THEORY_QUIZ_SEO_KEYWORDS = [
  "თეორიის ბილეთები",
  "თეორიის ბილეთი",
  "მართვის თეორია",
  "მართვის თეორიის ბილეთები",
  "გამოცდის მომზადება თეორია",
  "თეორიის გამოცდა",
  "საგზაო წესები",
  "თეორიის კითხვები",
  "თეორია 20 კითხვა",
  "თეორია ონლაინ",
  "ქვიზი",
  "ქვიზი მართვის თეორია",
  "პრაქტიკული გამოცდის ქვიზი",
  "20 კითხვა ქვიზი",
  "სარჩევი ქვიზი",
  "მართვის მოწმობის თეორია",
] as const;