const DATE_DMY = /^(\d{2})-(\d{2})-(\d{4})$/;
const TIME_AND_PRICE = /^(\d{1,2}:\d{2})(?:\s*\((\d+)\s*ლარი\))?/;

export function parseSaBookingDate(value: string): Date | null {
  const match = DATE_DMY.exec(value.trim());
  if (!match) return null;
  const [, dd, mm, yyyy] = match;
  return new Date(`${yyyy}-${mm}-${dd}T00:00:00.000Z`);
}

export function toSaExamDateIso(value: Date): string {
  return value.toISOString().slice(0, 10);
}

export function parseSaTimeFrameName(value: string): {
  timeLabel: string;
  priceGel: number | null;
} {
  const match = TIME_AND_PRICE.exec(value.trim());
  if (!match) {
    return { timeLabel: value.trim(), priceGel: null };
  }
  return {
    timeLabel: match[1] ?? value.trim(),
    priceGel: match[2] ? Number(match[2]) : null,
  };
}