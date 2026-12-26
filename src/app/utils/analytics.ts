import {
  addDays,
  endOfMonth,
  format,
  startOfDay,
  startOfMonth,
  subDays,
  subMonths,
} from "date-fns";
export function chartBuckets(period: string, now = new Date()) {
  if (["3 months", "6 months", "1 year"].includes(period)) {
    const count = period === "3 months" ? 3 : period === "6 months" ? 6 : 12;
    return Array.from({ length: count }, (_, i) => {
      const d = subMonths(now, count - 1 - i);
      return {
        start: format(startOfMonth(d), "yyyy-MM-dd"),
        end: format(endOfMonth(d), "yyyy-MM-dd"),
        label: format(d, "MMM"),
      };
    });
  }
  const days = period === "7 days" ? 7 : 30;
  const count = period === "7 days" ? 7 : 6;
  const size = days / count;
  const first = startOfDay(subDays(now, days - 1));
  return Array.from({ length: count }, (_, i) => {
    const start = addDays(first, i * size);
    const end = addDays(start, size - 1);
    return {
      start: format(start, "yyyy-MM-dd"),
      end: format(end, "yyyy-MM-dd"),
      label: format(start, "dd MMM"),
    };
  });
}
