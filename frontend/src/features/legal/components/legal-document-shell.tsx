import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";

import { LegalContactBlock } from "@/features/legal/components/legal-contact-block";
import { LegalSections } from "@/features/legal/components/legal-sections";
import type { LegalSection } from "@/features/legal/types";
import {
  APP_BRAND_NAME,
  APP_BRAND_NAME_LATIN,
  APP_LEGAL_LAST_UPDATED,
} from "@/lib/site-config";

type LegalDocumentShellProps = {
  title: string;
  titleEn: string;
  sections: LegalSection[];
  contactFooter?: boolean;
  relatedLinks?: { href: string; label: string }[];
  backHref?: string;
  backLabel?: string;
  children?: ReactNode;
};

export function LegalDocumentShell({
  title,
  titleEn,
  sections,
  contactFooter = true,
  relatedLinks,
  backHref = "/",
  backLabel = "მთავარზე დაბრუნება",
  children,
}: LegalDocumentShellProps) {
  return (
    <main className="min-h-screen bg-background px-4 py-8 md:px-8 md:py-12">
      <article className="mx-auto max-w-3xl rounded-2xl border border-border/60 bg-card p-6 shadow-sm md:p-10">
        <Link
          href={backHref}
          className="mb-8 inline-flex items-center gap-2 text-sm text-primary hover:underline"
        >
          <ArrowLeft className="size-4" aria-hidden />
          {backLabel}
        </Link>

        <p className="text-xs font-bold tracking-[0.2em] text-primary uppercase">
          {APP_BRAND_NAME_LATIN}
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground md:text-4xl">
          {title}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">{titleEn}</p>
        <p className="mt-3 text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{APP_BRAND_NAME}</span>{" "}
          ({APP_BRAND_NAME_LATIN}) · ბოლო განახლება: {APP_LEGAL_LAST_UPDATED}
        </p>

        <div className="mt-8">
          <LegalSections sections={sections} />
        </div>

        {children}

        {contactFooter ? (
          <footer className="mt-10 border-t border-border/60 pt-8">
            <h2 className="mb-4 text-lg font-semibold text-foreground">
              საკონტაქტო ინფორმაცია
            </h2>
            <LegalContactBlock />
          </footer>
        ) : null}

        {relatedLinks && relatedLinks.length > 0 ? (
          <nav
            className="mt-8 flex flex-wrap gap-4 border-t border-border/60 pt-6 text-sm"
            aria-label="დაკავშირებული დოკუმენტები"
          >
            {relatedLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="font-medium text-primary hover:underline"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        ) : null}
      </article>
    </main>
  );
}