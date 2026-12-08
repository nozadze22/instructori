/** Stored as profile.hourlyRate in API — shown to students as one fixed lesson price (₾). */
export function formatInstructorFixedPrice(amount: number) {
  return `₾${amount}`;
}

export const INSTRUCTOR_FIXED_PRICE_LABEL = "ფიქსირებული საფასური";
export const INSTRUCTOR_FIXED_PRICE_SHORT = "ფიქსირებული ტარიფი";