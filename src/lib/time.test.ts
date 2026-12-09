import { describe, expect, it } from "vitest";
import { addBusinessDays, businessDaysBetween, isValidTimeZone, zonedTimeToUtc } from "./time";

const LAGOS = "Africa/Lagos"; // UTC+1, no DST

describe("time zones", () => {
  it("validates IANA names", () => {
    expect(isValidTimeZone("Africa/Lagos")).toBe(true);
    expect(isValidTimeZone("Mars/Olympus")).toBe(false);
  });

  it("converts wall-clock time in a zone to UTC, across DST", () => {
    expect(zonedTimeToUtc(2026, 12, 8, 17, 0, LAGOS).toISOString()).toBe("2026-12-08T16:00:00.000Z");
    // New York: EDT (-4) in July, EST (-5) in December.
    expect(zonedTimeToUtc(2026, 7, 1, 9, 0, "America/New_York").toISOString()).toBe("2026-07-01T13:00:00.000Z");
    expect(zonedTimeToUtc(2026, 12, 1, 9, 0, "America/New_York").toISOString()).toBe("2026-12-01T14:00:00.000Z");
  });
});

describe("addBusinessDays", () => {
  it("skips the weekend: Friday + 1 = Monday, same local time", () => {
    const friday5pm = zonedTimeToUtc(2026, 12, 11, 17, 0, LAGOS);
    expect(addBusinessDays(friday5pm, 1, LAGOS).toISOString()).toBe("2026-12-14T16:00:00.000Z");
  });

  it("Thursday + 3 crosses the weekend to Tuesday", () => {
    const thursday = zonedTimeToUtc(2026, 12, 10, 9, 30, LAGOS);
    expect(addBusinessDays(thursday, 3, LAGOS).toISOString()).toBe("2026-12-15T08:30:00.000Z");
  });

  it("counts in the deadline's zone, not UTC", () => {
    // 00:30 Saturday in Lagos is still Friday 23:30 UTC. Counting in UTC would give Monday 23:30 UTC;
    // counting in Lagos gives Monday 00:30 Lagos = Sunday 23:30 UTC.
    const satEarly = zonedTimeToUtc(2026, 12, 12, 0, 30, LAGOS);
    expect(satEarly.toISOString()).toBe("2026-12-11T23:30:00.000Z");
    expect(addBusinessDays(satEarly, 1, LAGOS).toISOString()).toBe("2026-12-13T23:30:00.000Z");
  });

  it("skips holidays and rolls a weekend start forward for 0 days", () => {
    const thu = zonedTimeToUtc(2026, 12, 24, 12, 0, LAGOS);
    expect(addBusinessDays(thu, 1, LAGOS, { holidays: ["2026-12-25"] }).toISOString()).toBe("2026-12-28T11:00:00.000Z");
    const sun = zonedTimeToUtc(2026, 12, 13, 12, 0, LAGOS);
    expect(addBusinessDays(sun, 0, LAGOS).toISOString()).toBe("2026-12-14T11:00:00.000Z");
  });

  it("supports other weekends", () => {
    // Friday/Saturday weekend: Thursday + 1 = Sunday.
    const thu = zonedTimeToUtc(2026, 12, 10, 10, 0, "Asia/Riyadh");
    expect(addBusinessDays(thu, 1, "Asia/Riyadh", { weekend: [5, 6] }).toISOString()).toBe("2026-12-13T07:00:00.000Z");
  });

  it("rejects bad input", () => {
    expect(() => addBusinessDays(new Date(), -1, LAGOS)).toThrow();
    expect(() => addBusinessDays(new Date(), 1.5, LAGOS)).toThrow();
    expect(() => addBusinessDays(new Date(), 1, "Nowhere/City")).toThrow(/time zone/);
  });
});

describe("businessDaysBetween", () => {
  it("counts weekdays only, signed", () => {
    const fri = zonedTimeToUtc(2026, 12, 11, 9, 0, LAGOS);
    const tue = zonedTimeToUtc(2026, 12, 15, 9, 0, LAGOS);
    expect(businessDaysBetween(fri, tue, LAGOS)).toBe(2);
    expect(businessDaysBetween(tue, fri, LAGOS)).toBe(-2);
  });
});
