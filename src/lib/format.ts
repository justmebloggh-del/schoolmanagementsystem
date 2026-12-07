const TZ = "Africa/Accra";

/** DD MMM YYYY in Ghana time. */
export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value.length === 10 ? `${value}T00:00:00Z` : value) : value;
  if (Number.isNaN(d.getTime())) return "—";
  const parts = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: value && typeof value === "string" && value.length === 10 ? "UTC" : TZ }).format(d);
  return parts.replace(/\./g, "");
}

export function formatTime(value: string | null | undefined): string {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: TZ }).format(new Date(value));
}

export function fullName(s: { first_name: string; last_name: string } | null | undefined): string {
  return s ? `${s.first_name} ${s.last_name}` : "—";
}
