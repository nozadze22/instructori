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