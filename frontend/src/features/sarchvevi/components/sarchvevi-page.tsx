import { BookOpen } from "lucide-react";

import { SarchveviQuizSection } from "@/features/sarchvevi/components/sarchvevi-quiz-section";

/** ფაილი: `frontend/public/quze-vidoe/სარჩევი.mp4` */
const SARCHVEVI_VIDEO_SRC = `/quze-vidoe/${encodeURIComponent("სარჩევი.mp4")}`;

export function SarchveviPage() {
  return (
    <main className="min-h-screen bg-background px-4 py-10 md:px-8 md:py-14">
      <div className="mx-auto max-w-4xl">
        <header className="mb-10 space-y-3 text-center md:mb-12 md:text-left">
          <p className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.2em] text-primary uppercase">
            <BookOpen className="size-4" aria-hidden />
            სარჩევი
          </p>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground md:text-4xl">
            საგამოცდო სარჩევი
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-muted-foreground">
            უყურე ვიდეოს და გადადი ქვემოთ პრაქტიკული გამოცდის კითხვებზე — უფასო,
            შესვლის გარეშეც.
          </p>
        </header>

        <section
          aria-label="სარჩევის ვიდეო"
          className="mb-10 overflow-hidden rounded-2xl border border-white/10 bg-card shadow-sm"
        >
          <video
            className="aspect-video w-full bg-black object-contain"
            controls
            playsInline
            preload="metadata"
          >
            <source src={SARCHVEVI_VIDEO_SRC} type="video/mp4" />
            თქვენი ბრაუზერი ვიდეოს არ უჭერს მხარს.
          </video>
        </section>

        <SarchveviQuizSection autoOpenFirstQuiz studyModeBrowse />
      </div>
    </main>
  );
}
