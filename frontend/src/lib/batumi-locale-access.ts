/** Profile city value for Batumi pilot (route RU voice + UI language switch). */
export const BATUMI_CITY_LABEL = "ბათუმი";

export function profileCityIsBatumi(city: string | null | undefined): boolean {
  const trimmed = city?.trim();
  if (!trimmed) return false;
  if (trimmed === BATUMI_CITY_LABEL) return true;
  return trimmed.toLowerCase() === "batumi";
}