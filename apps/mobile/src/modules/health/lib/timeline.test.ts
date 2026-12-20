/// <reference types="bun" />
import { expect, test } from "bun:test";
import { timeline, historyRows } from "./timeline";
const now = new Date(2026, 2, 1, 8);
const at = now.toISOString();
const rows = timeline(
	{
		medicines: [],
		labs: [],
		records: [],
		doses: [{ id: "a", day: "2026-02-28", minutes: 1380, medicineId: "old", status: "taken", at }],
		readings: [
			{
				id: "a",
				kind: "sleep",
				value: 400,
				value2: null,
				source: "healthkit",
				at,
				note: "",
				context: null,
			},
		],
		symptoms: [
			{ id: "a", kind: "headache", severity: 1, day: "2026-03-01", at, note: "on waking" },
		],
		checkups: [
			{
				id: "a",
				kind: "doctor",
				title: "Review",
				on: "2026-03-02",
				done: false,
				repeatMonths: null,
				note: "",
			},
		],
	},
	[{ id: "2026-03-01", wakeAt: at, bedAt: new Date(now.getTime() - 420 * 60000).toISOString() }],
);
test("sleep sources are distinct and searchable without summing times", () => {
	expect(historyRows(rows, now, 1, "Sleep", "")).toHaveLength(2);
	expect(historyRows(rows, now, 1, "All", "Apple Health")[0]?.title).toContain("400 min");
	expect(historyRows(rows, now, 1, "Symptoms", "WAKING")).toHaveLength(1);
});
test("history keeps original dose day and excludes future checkups", () => {
	expect(historyRows(rows, now, 1, "Medication", "")).toEqual([]);
	expect(historyRows(rows, now, 2, "Medication", "")[0]?.title).toContain("Former medicine");
	expect(historyRows(rows, now, 0, "Visits", "")).toEqual([]);
	expect(new Set(rows.map((row) => row.id)).size).toBe(rows.length);
});
