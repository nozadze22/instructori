import { TriangleAlert } from "lucide-react";

import type { LegalSection } from "@/features/legal/types";

export function LegalSections({ sections }: { sections: LegalSection[] }) {
  return (
    <div className="space-y-8">
      {sections.map((section) => (
        <section key={section.title}>
          <h2 className="mb-3 text-lg font-semibold text-foreground md:text-xl">
            {section.title}
          </h2>
          <div className="space-y-3 text-base leading-7 text-muted-foreground">
            {section.blocks.map((block, index) => {
              if (block.type === "p") {
                return <p key={index}>{block.text}</p>;
              }
              if (block.type === "ul") {
                return (
                  <ul key={index} className="list-disc space-y-2 pl-5">
                    {block.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                );
              }
              if (block.type === "callout") {
                return (
                  <aside
                    key={index}
                    className="my-4 flex gap-3 rounded-2xl border border-amber-400/40 bg-linear-to-r from-amber-500/14 via-amber-500/8 to-amber-400/5 px-4 py-4 shadow-sm not-prose md:px-5"
                    aria-label={block.title}
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-amber-400/35 bg-amber-500/20 text-amber-700">
                      <TriangleAlert className="size-5" aria-hidden />
                    </span>
                    <div className="min-w-0 space-y-1.5 text-amber-950 dark:text-amber-50">
                      <p className="text-sm font-semibold text-amber-950 dark:text-amber-100">
                        {block.title}
                      </p>
                      {block.paragraphs.map((paragraph) => (
                        <p
                          key={paragraph}
                          className="text-sm leading-6 text-amber-950/88 dark:text-amber-50/90"
                        >
                          {paragraph}
                        </p>
                      ))}
                      {block.link ? (
                        <p className="text-sm leading-6">
                          <a
                            href={block.link.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-semibold text-amber-950 underline underline-offset-2 hover:text-amber-800 dark:text-amber-50"
                          >
                            {block.link.label}
                          </a>
                        </p>
                      ) : null}
                    </div>
                  </aside>
                );
              }
              return (
                <ol key={index} className="list-decimal space-y-2 pl-5">
                  {block.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ol>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}