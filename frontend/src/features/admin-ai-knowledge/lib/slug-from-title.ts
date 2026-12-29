const GEO_TO_LATIN: Record<string, string> = {
  ა: "a",
  ბ: "b",
  გ: "g",
  დ: "d",
  ე: "e",
  ვ: "v",
  ზ: "z",
  თ: "t",
  ი: "i",
  კ: "k",
  ლ: "l",
  მ: "m",
  ნ: "n",
  ო: "o",
  პ: "p",
  ჟ: "zh",
  რ: "r",
  ს: "s",
  ტ: "t",
  უ: "u",
  ფ: "f",
  ქ: "q",
  ღ: "gh",
  ყ: "y",
  შ: "sh",
  ჩ: "ch",
  ც: "ts",
  ძ: "dz",
  წ: "w",
  ჭ: "ch",
  ხ: "kh",
  ჯ: "j",
  ჰ: "h",
};

export function slugFromTitle(title: string): string {
  const lowered = title.trim().toLowerCase();
  let out = "";
  for (const char of lowered) {
    if (GEO_TO_LATIN[char]) {
      out += GEO_TO_LATIN[char];
    } else if (/[a-z0-9]/.test(char)) {
      out += char;
    } else if (/\s|[-_./]/.test(char)) {
      out += "-";
    }
  }
  return out
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
}

/** Admin ingest — slug is never typed by hand. */
export function buildAutoDocumentSlug(title: string): string {
  const fromTitle = slugFromTitle(title);
  if (fromTitle.length >= 2) return fromTitle;
  return `doc-${Date.now().toString(36)}`;
}