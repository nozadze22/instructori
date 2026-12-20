import type { Metadata } from "next";
import { Suspense } from "react";

import { LoadingFallback } from "@/components/shared/loading";
import { QuizTicketTestPage } from "@/features/quizzes/components/quiz-ticket-test-page";
import {
  parseLicenseCategoryId,
  type LicenseCategoryId,
} from "@/features/quizzes/license-category";
import { THEORY_BASE_PATH } from "@/lib/learning-paths";
import {
  fetchTheoryTicketForSeo,
  theoryTicketDescriptionForSeo,
  theoryTicketTitleForSeo,
  THEORY_QUIZ_SEO_KEYWORDS,
} from "@/lib/seo-theory";
import { buildPageMetadata } from "@/lib/seo";

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ license?: string }>;
};

async function resolveLicense(
  searchParams: PageProps["searchParams"],
): Promise<LicenseCategoryId> {
  const { license } = await searchParams;
  return parseLicenseCategoryId(license ?? null);
}

export async function generateMetadata({
  params,
  searchParams,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const license = await resolveLicense(searchParams);
  const ticket = await fetchTheoryTicketForSeo(slug, license);
  const path = `${THEORY_BASE_PATH}/${slug}/test`;

  if (!ticket) {
    return buildPageMetadata({
      title: "გამოცადე თავი — თეორიის ბილეთი",
      path,
      description:
        "ბილეთის კითხვები საკუთარი თავის შემოწმების რეჟიმში ონლაინ.",
      keywords: [...THEORY_QUIZ_SEO_KEYWORDS],
    });
  }

  const title = `${theoryTicketTitleForSeo(ticket, license)} — ტესტი`;
  const description = `გამოცადე შენი თავი: ${theoryTicketDescriptionForSeo(ticket, license)}`;

  return buildPageMetadata({
    title,
    description,
    path,
    keywords: [
      ...THEORY_QUIZ_SEO_KEYWORDS,
      "გამოცადე თავი",
      `ბილეთი ${ticket.number}`,
    ],
  });
}

export default async function TheoryTicketTestRoute({ params }: PageProps) {
  const { slug } = await params;
  return (
    <Suspense fallback={<LoadingFallback message="იტვირთება..." />}>
      <QuizTicketTestPage slug={slug} />
    </Suspense>
  );
}