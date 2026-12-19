/// <reference types="bun" />
import { test, expect } from "bun:test";
import { parsePlan, type Block, type Routine } from "./daily-model";
import { personalBlocks, restoreDraft, routinesFor } from "./routines";

const block: Block = {
	id: "walk",
	module: "daily-life",
	title: "Walk",
	minutes: 630,
	length: 20,
	detail: "",
	fixed: true,
	priority: "Important",
};
const rule: Routine = { block, cadence: "Weekly", weekday: 6 };
const day = {
	id: "2026-12-19",
	blocks: [block],
	createdAt: "2026-12-19T01:00:00Z",
	routines: [rule],
};
test("rules survive a gap, ignore future plans and stop on an explicit empty list", () => {
	const plans = [
		{ ...day, id: "2026-12-28", routines: [] },
		day,
		{ id: "2026-12-21", blocks: [], createdAt: day.createdAt },
	];
	expect(routinesFor(plans, "2026-12-18")).toEqual([]);
	expect(routinesFor(plans, "2026-12-26")).toEqual([rule]);
	expect(routinesFor(plans, "2026-12-28")).toEqual([]);
});
test("local weekday schedules keep their time and collapse simultaneous carryover", () => {
	for (const weekday of [0, 1, 2, 3, 4, 5, 6]) {
		for (const cadence of ["Weekly", "Weekdays", "Weekends", "Every day"] as const) {
			const due =
				cadence === "Weekly"
					? weekday === 6
					: cadence === "Every day" ||
						(weekday === 6 || weekday === 0) === (cadence === "Weekends");
			expect(personalBlocks([{ ...rule, cadence }], weekday, [])).toEqual(due ? [block] : []);
		}
	}
	expect(personalBlocks([rule], 6, [{ ...block, minutes: 700 }])).toEqual([block]);
});
test("previous versions round-trip without nesting, invalid and linked repeats are rejected", () => {
	const parsed = parsePlan(
		JSON.parse(
			JSON.stringify({
				...day,
				previous: day,
				routines: [
					rule,
					null,
					{ ...rule, weekday: 7 },
					{ ...rule, block: { ...block, module: "food" } },
				],
			}),
		),
	);
	expect(parsed?.routines).toEqual([rule]);
	expect(parsed?.previous).toEqual({ blocks: [block], routines: [rule] });
});
test("restoring a plan keeps tracked work and updates prayer time", () => {
	const prayer = { ...block, id: "faith-asr", minutes: 950 };
	const snapshot = { blocks: [prayer], routines: [] };
	const updated = { ...prayer, minutes: 990 };
	expect(restoreDraft(snapshot, [block], ["walk"], [updated], 720)).toEqual({
		blocks: [block, updated],
		routines: [],
	});
	expect(snapshot.blocks).toEqual([prayer]);
});
