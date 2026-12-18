const SERVER_UNREACHABLE_PATTERNS = [
  /api proxy failed/i,
  /fetch failed/i,
  /failed to fetch/i,
  /networkerror/i,
  /network request failed/i,
  /econnrefused/i,
  /enotfound/i,
  /etimedout/i,
  /\b502\b/,
  /\b503\b/,
  /\b504\b/,
];

/** Exact match (case-insensitive) → Georgian user-facing text */
const EXACT_API_MESSAGES: Record<string, string> = {
  "invalid credentials": "ელფოსტა ან პაროლი არასწორია.",
  unauthorized: "გთხოვთ, თავიდან შეხვიდეთ სისტემაში.",
  "user not found": "მომხმარებელი ვერ მოიძებნა.",
  "account is blocked": "ანგარიში დაბლოკილია. დახმარებისთვის დაგვიკავშირდით.",
  "instructor package expired":
    "შენი პაკეტის ვადა ამოწურულია. გასაგრძელებლად აირჩიე პაკეტი და გადაიხადე.",
  "account is deactivated":
    "ანგარიში დევაქტივირებულია. შესვლისას ხელახლა გააქტიურდება.",
  "admin accounts cannot be deactivated":
    "ადმინისტრატორის ანგარიშის დევაქტივაცია შეუძლებელია.",
  "admin accounts cannot be deleted":
    "ადმინისტრატორის ანგარიშის წაშლა შეუძლებელია.",
  "logged in on another device":
    "სესია შეწყვეტილია — სისტემაში სხვა მოწყობიდან შესვლა მოხდა.",
  "invalid refresh token": "სესიის ვადა ამოიწურა. გთხოვთ, თავიდან შეხვიდეთ.",
  "refresh token missing": "სესიის ვადა ამოიწურა. გთხოვთ, თავიდან შეხვიდეთ.",
  "invalid token": "სესია ვადაგასულია. გთხოვთ, თავიდან შეხვიდეთ.",
  "email already registered": "ეს ელფოსტა უკვე რეგისტრირებულია.",
  "passwords do not match": "პაროლები ერთმანეთს არ ემთხვევა.",
  "current password is incorrect": "მიმდინარე პაროლი არასწორია.",
  "new password must be different from the current password":
    "ახალი პაროლი მიმდინარე პაროლისგან განსხვავებული უნდა იყოს.",
  "name must be at least 2 characters": "სახელი მინიმუმ 2 სიმბოლო უნდა იყოს.",
  "you are already linked to an instructor": "უკვე ხარ ინსტრუქტორის ჯგუფთან დაკავშირებული.",
  "image file is required": "აირჩიე სურათი.",
  "image file is too large": "სურათის ფაილი ძალიან დიდია.",
  "message is too short": "შეტყობინება ძალიან მოკლეა.",
  "captcha verification required":
    "გთხოვთ, დაადასტუროთ, რომ რობოტი არ ხართ.",
  "captcha verification failed":
    "დაცვის შემოწმება ვერ მოხერხდა. სცადე ხელახლა.",
  "contact daily limit exceeded":
    "დღეში მაქსიმუმ 3 შეტყობინების გაგზავნა შეიძლება. სცადე ხვალ.",
  "email verification pending":
    "ელფოსტა ჯერ არ არის დადასტურებული. გახსენი ბმული შენს ელფოსტაში.",
  "invalid or expired password reset link":
    "აღდგენის ბმული ვადაგასულია, უკვე გამოყენებულია ან არასწორია.",
  "invalid or expired verification link":
    "დადასტურების ბმული ვადაგასულია ან არასწორია.",
  "no pending registration for this email":
    "ამ ელფოსტაზე მოლოდინში რეგისტრაცია ვერ მოიძებნა. დაიწყე ხელახლა.",
  "you already own this route": "ეს მარშრუტი უკვე გაქვს შენახული.",
  "session is already finished": "სესია უკვე დასრულებულია.",
  "route not found": "მარშრუტი ვერ მოიძებნა.",
  "profile not found": "პროფილი ვერ მოიძებნა.",
  "forbidden": "ამ მოქმედების განხორციელება არ გინდათ.",
  "access pending approval":
    "ანგარიში ჯერ არ არის დამტკიცებული — მარშრუტებს მიიღებ აქტივაციის შემდეგ.",
  "not found": "მოთხოვნილი მონაცემი ვერ მოიძებნა.",
  "could not generate instructor code":
    "ინსტრუქტორის კოდის შექმნა ვერ მოხერხდა. სცადე ხელახლა.",
  "could not create instructor code":
    "ინსტრუქტორის კოდის შექმნა ვერ მოხერხდა. სცადე ხელახლა.",
  "you cannot view this route": "ამ მარშრუტის ნახვა არ გაქვს უფლება.",
  "you cannot modify this route": "ამ მარშრუტის რედაქტირება არ გაქვს უფლება.",
  "only published system routes can be saved":
    "შენახვა შეიძლება მხოლოდ გამოქვეყნებული სისტემური მარშრუტის.",
  "not a student of this instructor":
    "შენ ჯერ არ ხარ ამ ინსტრუქტორის მოსწავლე.",
  "you can only review instructors you learn with":
    "შენ ჯერ არ ხარ ამ ინსტრუქტორის მოსწავლე.",
  "only students can submit reviews":
    "შეფასების დატოვება მხოლოდ სტუდენტის ანგარიშით შეიძლება.",
  "you already reviewed this instructor. update your existing review instead.":
    "ამ ინსტრუქტორზე უკვე დატოვებული გაქვს შეფასება — განაახლე არსებული.",
  "you can only edit your own review":
    "სხვისი შეფასების რედაქტირება შეუძლებელია.",
  "already linked to this instructor — use chat":
    "უკვე ხარ ამ ინსტრუქტორთან დაკავშირებული — გამოიყენე ჩატი.",
  "conversation already approved — use chat":
    "მოთხოვნა უკვე დამტკიცებულია — გახსენი ჩატი.",
  "a request is already pending":
    "მოთხოვნა უკვე გაგზავნილია — დაელოდე ინსტრუქტორს.",
  "pending request not found":
    "მოთხოვნა ვერ მოიძებნა — შესაძლოა უკვე გადაწყვეტილია.",
  "maximum attempts reached for this quiz":
    "ამ ვიქტორინაზე 5 მცდელობა უკვე ამოიწურა — ნახე სწორი პასუხები.",
  "you already have an in-progress attempt for this quiz":
    "გაქვს მიმდინარე მცდელობა — გააგრძელე ან დაასრულე იგი.",
  "cannot delete platform service with payment orders; deactivate it instead":
    "ამ პაკეტზე უკვე არის გადახდების ისტორია — წაშლის ნაცვლად გამოართე პაკეტი.",
  "could not start payment. try again later.":
    "გადახდის დაწყება ვერ მოხერხდა. სცადე ხელახლა.",
  "online payment is not configured yet":
    "ონლაინ გადახდა ჯერ არ არის ჩართული სერვერზე. დაგვიკავშირდი.",
  "payment is temporarily unavailable. try again later.":
    "გადახდა დროებით მიუწვდომელია — სცადე ხელახლა ან დაგვიკავშირდი.",
};

/** Substring match → Georgian */
const PARTIAL_API_MESSAGES: Array<{ pattern: RegExp; text: string }> = [
  {
    pattern: /access pending|pending approval/i,
    text: "ანგარიში ჯერ არ არის დამტკიცებული.",
  },
  {
    pattern:
      /forbidden|you cannot|\bonly (admins|instructors|students) can\b/i,
    text: "ამ მოქმედებისთვის გთხოვთ, შეხვიდე სათანადო ანგარიშით.",
  },
  {
    pattern: /too large/i,
    text: "ფაილი ძალიან დიდია.",
  },
  {
    pattern: /validation failed|must be|should not be empty/i,
    text: "შეამოწმე ველები — ზოგიერთი მონაცემი არასწორია.",
  },
  {
    pattern: /theory სერვისი|თეორიის სერვისი/i,
    text: "თეორიის სერვისი დროებით მიუწვდომელია. სცადე ხელახლა ან დაგვიკავშირდი.",
  },
];

export const API_ERROR_MESSAGES = {
  serverUnavailable:
    "სერვისი დროებით მიუწვდომელია. სცადე რამდენიმე წუთში — თუ პრობლემა გრძელდება, დაგვიკავშირდი.",
  generic: "რაღაც ისე არ გამოვიდა. სცადე ხელახლა.",
} as const;

const GEORGIAN_SCRIPT = /[\u10A0-\u10FF]/;

function extractMessage(error: unknown): string {
  if (error instanceof Error) return error.message.trim();
  if (typeof error === "string") return error.trim();
  return "";
}

function containsGeorgian(text: string): boolean {
  return GEORGIAN_SCRIPT.test(text);
}

function mapKnownMessage(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const key = trimmed.toLowerCase();
  if (EXACT_API_MESSAGES[key]) {
    return EXACT_API_MESSAGES[key];
  }

  for (const { pattern, text } of PARTIAL_API_MESSAGES) {
    if (pattern.test(trimmed)) return text;
  }

  return null;
}

/** Nest/class-validator arrays: "email must be an email, ..." */
function mapCompoundMessage(raw: string): string | null {
  const parts = raw.split(",").map((p) => p.trim()).filter(Boolean);
  if (parts.length <= 1) return null;

  const mapped = parts
    .map((part) => mapKnownMessage(part) ?? (containsGeorgian(part) ? part : null))
    .filter(Boolean) as string[];

  if (mapped.length === 0) return null;
  return mapped.join(" ");
}

export function humanizeApiError(
  error: unknown,
  fallback?: string,
): string {
  const message = extractMessage(error);

  if (!message) {
    return fallback ?? API_ERROR_MESSAGES.generic;
  }

  if (SERVER_UNREACHABLE_PATTERNS.some((pattern) => pattern.test(message))) {
    return API_ERROR_MESSAGES.serverUnavailable;
  }

  if (/^request failed:/i.test(message)) {
    return API_ERROR_MESSAGES.serverUnavailable;
  }

  if (/^<!doctype html|^<html/i.test(message)) {
    return API_ERROR_MESSAGES.serverUnavailable;
  }

  const exact = mapKnownMessage(message);
  if (exact) return exact;

  const compound = mapCompoundMessage(message);
  if (compound) return compound;

  if (containsGeorgian(message)) {
    return message;
  }

  // Technical English from proxy — already partly Georgian in api.ts
  if (message.includes("API proxy") || message.includes("backend")) {
    return API_ERROR_MESSAGES.serverUnavailable;
  }

  return fallback ?? API_ERROR_MESSAGES.generic;
}
