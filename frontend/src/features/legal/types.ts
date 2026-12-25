export type LegalBlock =
  | { type: "p"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | {
      type: "callout";
      title: string;
      paragraphs: string[];
      link?: { href: string; label: string };
    };

export type LegalSection = {
  title: string;
  blocks: LegalBlock[];
};