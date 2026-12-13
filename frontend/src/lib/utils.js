// Utility function to conditionally join class names
export function cn(...classes) {
  return classes.filter(Boolean).join(" ")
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
