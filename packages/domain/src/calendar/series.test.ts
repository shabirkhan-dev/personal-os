/// <reference types="bun" />
import { test, expect } from "bun:test";
import { eventItems, parseEvent, localStart, conflicts } from "./index";
const series = parseEvent({
	id: "a",
	title: "Lesson",
	date: "2026-01-31",
	start: 540,
	end: 600,
	repeat: "Monthly",
	zone: "America/New_York",
	travel: 15,
})!;
test("month-end repeats skip missing dates and follow daylight saving", () => {
	const rows = eventItems([series], "2026-01-01", "2026-03-31", "UTC");
	expect(rows.map((item) => [item.date, item.minutes])).toEqual([
		["2026-01-31", 840],
		["2026-03-31", 780],
	]);
	expect(rows[0]?.id).not.toBe(rows[1]?.id);
});
test("skips and inclusive end dates apply in the event zone even across the date line", () => {
	const daily = {
		...series,
		repeat: "Daily" as const,
		exceptions: ["2026-02-01"],
		until: "2026-02-02",
		zone: "Pacific/Kiritimati",
	};
	const rows = eventItems([daily], "2026-01-30", "2026-02-03", "UTC");
	expect(rows.map((row) => row.date)).toEqual(["2026-01-30", "2026-02-01"]);
	expect(rows[1]?.origin).toBe("2026-02-02");
});
test("DST gaps advance and ambiguous times select the first occurrence", () => {
	expect(localStart("2026-03-08", 150, "America/New_York", "UTC").minutes).toBe(450);
	expect(localStart("2026-11-01", 90, "America/New_York", "UTC").minutes).toBe(330);
});
test("travel can create a conflict, adjoining reservations do not", () => {
	const row = eventItems([series], series.date, series.date, "America/New_York")[0]!;
	expect(conflicts([row, { ...row, id: "b", minutes: 605 }])).toHaveLength(1);
	expect(conflicts([row, { ...row, id: "b", minutes: 615 }])).toEqual([]);
});
test("weekly, weekday and legacy one-off entries keep local times", () => {
	const event = { ...series, zone: "" };
	expect(eventItems([{ ...event, repeat: "Weekly" }], series.date, "2026-02-07")).toHaveLength(2);
	expect(eventItems([{ ...event, repeat: "Weekdays" }], series.date, "2026-02-07")).toHaveLength(5);
	expect(parseEvent({ ...series, date: "2026-02-30" })).toBeNull();
	const once = parseEvent({ ...event, repeat: "unknown" })!;
	expect(eventItems([once], series.date, "2026-12-31", "Asia/Tokyo")).toMatchObject([
		{ minutes: 540 },
	]);
});
