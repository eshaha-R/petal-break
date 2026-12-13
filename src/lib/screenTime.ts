/** Buckets for the manual check-in, stored as a representative number of minutes. */
export const SCREEN_BUCKETS = [
  { minutes: 15, label: 'Under 30m' },
  { minutes: 45, label: '30m–1h' },
  { minutes: 90, label: '1–2h' },
  { minutes: 150, label: '2–3h' },
  { minutes: 210, label: '3–4h' },
  { minutes: 270, label: '4h+' },
] as const

export function bucketLabel(minutes: number | undefined): string {
  if (minutes === undefined) return 'not logged'
  const exact = SCREEN_BUCKETS.find((b) => b.minutes === minutes)
  if (exact) return exact.label
  return minutes < 60 ? `${minutes}m` : `${Math.floor(minutes / 60)}h ${minutes % 60}m`
}

