import { Suspense } from "react";

import { LoadingFallback } from "@/components/shared/loading";
import { InstructorNoteFormPage } from "@/features/instructor-notes/components/instructor-note-form-page";

export default function NewNotePage() {
  return (
    <Suspense
      fallback={<LoadingFallback />}
    >
      <InstructorNoteFormPage />
    </Suspense>
  );
}
