import type { Metadata } from "next";
import { Suspense } from "react";

import { LearningResourceJsonLd } from "@/components/seo/learning-resource-json-ld";
import { LoadingFallback } from "@/components/shared/loading";
import { QuizDetailPage } from "@/features/quizzes/components/quiz-detail-page";
import {
  parseLicenseCategoryId,
  type LicenseCategoryId,
} from "@/features/quizzes/license-category";
import { THEORY_BASE_PATH } from "@/lib/learning-paths";
import {
  buildLearningResourceJsonLd,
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
  const path = `${THEORY_BASE_PATH}/${slug}`;

  if (!ticket) {
    return buildPageMetadata({
      title: `თეორიის ბილეთი №${slug}`,
      path,
      description:
        "თეორიის ბილეთი სწავლის რეჟიმით — კითხვები და განმარტებები ონლაინ.",
      keywords: [...THEORY_QUIZ_SEO_KEYWORDS],
    });
  }

  return buildPageMetadata({
    title: theoryTicketTitleForSeo(ticket, license),
    description: theoryTicketDescriptionForSeo(ticket, license),
    path,
    keywords: [
      ...THEORY_QUIZ_SEO_KEYWORDS,
      ticket.title,
      `ბილეთი ${ticket.number}`,
      `${ticket.questionCount} კითხვა`,
    ],
  });
}

export default async function TheoryTicketPage({
  params,
  searchParams,
}: PageProps) {
  const { slug } = await params;
  const license = await resolveLicense(searchParams);
  const ticket = await fetchTheoryTicketForSeo(slug, license);
  const path = `${THEORY_BASE_PATH}/${slug}`;
  const jsonLd =
    ticket != null
      ? buildLearningResourceJsonLd({
          name: theoryTicketTitleForSeo(ticket, license),
          description: theoryTicketDescriptionForSeo(ticket, license),
          path,
          questionCount: ticket.questionCount,
        })
      : null;

  return (
    <>
      {jsonLd ? <LearningResourceJsonLd data={jsonLd} /> : null}
      <Suspense fallback={<LoadingFallback message="იტვირთება..." />}>
        <QuizDetailPage slug={slug} />
      </Suspense>
    </>
  );
}