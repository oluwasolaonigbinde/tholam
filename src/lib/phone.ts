/**
 * Normalize phone to digits only for indexing/search.
 * Nigerian numbers: strip all non-digits (e.g. +234 801 234 5678 -> 2348012345678)
 */
export function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, "");
}
