import { ClipboardList } from "lucide-react";
import Link from "next/link";

import { SarchveviQuizSection } from "@/features/sarchvevi/components/sarchvevi-quiz-section";

const KVIZI_VIDEO_SRC = `/quze-vidoe/${encodeURIComponent("სარჩევი.mp4")}`;

export function KviziPage() {
  return (
    <main className="min-h-screen bg-background px-4 py-10 md:px-8 md:py-14">
      <div className="mx-auto max-w-4xl">
        <header className="mb-10 space-y-3 text-center md:mb-12 md:text-left">
          <p className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.2em] text-primary uppercase">
            <ClipboardList className="size-4" aria-hidden />
            ქვიზი
          </p>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground md:text-4xl">
            პრაქტიკული გამოცდის ქვიზი
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-muted-foreground">
            ეს არის <strong className="font-semibold text-foreground">პრაქტიკული</strong>{" "}
            მომზადება (20 კითხვა) — ცალკე{" "}
            <Link href="/theory" className="font-medium text-primary hover:underline">
              თეორიის ბილეთებისგან
            </Link>
            .
          </p>
        </header>

        <section
          aria-label="სასწავლო ვიდეო"
          className="mb-10 overflow-hidden rounded-2xl border border-white/10 bg-card shadow-sm"
        >
          <video
            className="aspect-video w-full bg-black object-contain"
            controls
            playsInline
            preload="metadata"
          >
            <source src={KVIZI_VIDEO_SRC} type="video/mp4" />
            თქვენი ბრაუზერი ვიდეოს არ უჭერს მხარს.
          </video>
        </section>

        <SarchveviQuizSection autoOpenFirstQuiz studyModeBrowse />
      </div>
    </main>
  );
}