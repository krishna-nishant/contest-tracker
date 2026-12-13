import { clsx } from "clsx"
import { twMerge } from "tailwind-merge"

// Join class names; later Tailwind classes override conflicting earlier ones
// (e.g. cn("p-6 pt-0", "p-4") -> "p-4")
export function cn(...inputs) {
  return twMerge(clsx(inputs))
}

// e.g. "Sun 14 Dec, 20:00", with the year added when it isn't this year
export function formatDate(dateString) {
  if (!dateString) return "Date not available"
  const date = new Date(dateString)
  return date.toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    ...(date.getFullYear() !== new Date().getFullYear() && { year: "numeric" }),
    hour: "2-digit",
    minute: "2-digit",
  })
}

// Duration in minutes -> "45m", "2h", "2h 30m", "7d", "1d 12h"
export function formatDuration(duration) {
  const minutes = Math.round(Number(duration))
  if (!minutes || minutes < 0) return "Unknown"

  const days = Math.floor(minutes / 1440)
  const hours = Math.floor((minutes % 1440) / 60)
  const mins = minutes % 60

  if (days > 0) return hours ? `${days}d ${hours}h` : `${days}d`
  if (hours > 0) return mins ? `${hours}h ${mins}m` : `${hours}h`
  return `${mins}m`
}

// Where a contest is relative to now, e.g. "starts in 1d 4h" / "ends in 2h 30m"
export function getContestStatus(contest, now = Date.now()) {
  const start = new Date(contest.start_time).getTime()
  const end = start + (Number(contest.duration) || 0) * 60 * 1000
  const span = (ms) => formatDuration(Math.max(1, Math.round(ms / 60000)))

  if (now < start) return { state: "upcoming", text: `starts in ${span(start - now)}` }
  if (now < end) return { state: "live", text: `ends in ${span(end - now)}` }
  return { state: "ended", text: "ended" }
}
