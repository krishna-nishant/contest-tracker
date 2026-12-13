import { describe, it, expect } from "vitest"
import { formatDuration, formatDate } from "../../src/lib/utils"

describe("formatDuration", () => {
  it("formats minutes, hours and days", () => {
    expect(formatDuration(45)).toBe("45m")
    expect(formatDuration(120)).toBe("2h")
    expect(formatDuration(150)).toBe("2h 30m")
    expect(formatDuration(1440)).toBe("1d")
    expect(formatDuration(2160)).toBe("1d 12h")
    expect(formatDuration(10080)).toBe("7d")
  })

  it("handles missing values", () => {
    expect(formatDuration(undefined)).toBe("Unknown")
    expect(formatDuration(0)).toBe("Unknown")
  })
})

describe("formatDate", () => {
  it("adds the year only for other years", () => {
    const thisYear = new Date().getFullYear()
    expect(formatDate(`${thisYear}-06-15T10:00:00Z`)).not.toContain(String(thisYear))
    expect(formatDate("2020-06-15T10:00:00Z")).toContain("2020")
  })
})

describe("getContestStatus", () => {
  const now = Date.parse("2026-12-13T12:00:00Z")
  const at = (iso, duration) => ({ start_time: iso, duration })

  it("reports upcoming, live and ended contests", async () => {
    const { getContestStatus } = await import("../../src/lib/utils")
    expect(getContestStatus(at("2026-12-14T16:00:00Z", 120), now)).toEqual({ state: "upcoming", text: "starts in 1d 4h" })
    expect(getContestStatus(at("2026-12-13T11:00:00Z", 180), now)).toEqual({ state: "live", text: "ends in 2h" })
    expect(getContestStatus(at("2026-12-13T08:00:00Z", 90), now)).toEqual({ state: "ended", text: "ended" })
  })
})
