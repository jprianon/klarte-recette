/** Dates locales (jamais en UTC : à La Réunion, minuit UTC tombe à 4 h). */

export function startOfWeek(d: Date): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
}
export function addDays(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}
export function ymd(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
/** « lundi 28 » */
export function dayName(d: Date): string {
  return `${d.toLocaleDateString("fr-FR", { weekday: "long" })} ${d.getDate() === 1 ? "1er" : d.getDate()}`;
}
/** « Du 28 décembre au 3 janvier » */
export function weekRange(start: Date): string {
  const end = addDays(start, 6);
  const n = (d: Date) => (d.getDate() === 1 ? "1er" : String(d.getDate()));
  const month = (d: Date) => d.toLocaleDateString("fr-FR", { month: "long" });
  return start.getMonth() === end.getMonth()
    ? `Du ${n(start)} au ${n(end)} ${month(end)}`
    : `Du ${n(start)} ${month(start)} au ${n(end)} ${month(end)}`;
}
