import { expect, test } from "bun:test";
import { prayerHistory } from "./prayer-history";
test("missed means explicitly marked within the selected local period", () => {
	const log = {
		id: "a",
		prayer: "fajr",
		day: "2026-01-01",
		status: "missed",
		at: "2026-01-01T07:00:00Z",
	} as const;
	expect(
		prayerHistory(
			[log, { ...log, status: "late" }, { ...log, day: "2026-01-08" }],
			new Date(2026, 0, 1),
			7,
			true,
		),
	).toEqual([log]);
});
