/**
 * Add 1 calendar month to date with end-of-month fallback.
 * If day > month length in target month, use last day of target month.
 */
export function addOneMonthEOM(date: Date): Date {
  const result = new Date(date);
  result.setMonth(result.getMonth() + 1);
  // If day overflowed (e.g. Jan 31 + 1 month = Mar 2 or 3), clamp to last day of month
  if (result.getDate() !== date.getDate()) {
    result.setDate(0); // Go to last day of previous month
  }
  return result;
}
