/// <reference types="bun" />
import { expect, test } from "bun:test";
import { RecordStore } from "@/lib/db/record-store";
import { memoryDriver } from "@/lib/db/testing/bun-driver";
import { transition, elapsedMs } from "./activity";
import { defaultSettings, emptyLog, parseLog, parsePlan, type Block } from "./daily-model";
import { extend } from "./extension";
import { typicalMinutes } from "./reflection";

const block: Block = {
	id: "walk",
	title: "Walk",
	detail: "",
	module: "daily-life",
	minutes: 600,
	length: 30,
	recovery: 10,
};
const activity = transition([], "walk", "running", 1000)[0]!;
const row = { ...block, done: false, activity };
test("preview extends from now after overrun and keeps plan intact", () => {
	const preview = extend([block], [row], [], "walk", 640, defaultSettings());
	expect(preview.blocks[0]?.length).toBe(55);
	expect(block.length).toBe(30);
});
test("extension preserves recovery, deadlines and appointments", () => {
	for (const agenda of [
		{ ...row, deadline: 640 },
		{ ...row, fixed: true },
		{ ...row, done: true },
	])
		expect(extend([block], [agenda], [], "walk", 620, defaultSettings()).changes).toEqual([]);
	const conflict = extend(
		[block],
		[row],
		[{ ...block, id: "a", minutes: 650, recovery: 0, title: "Doctor" }],
		"walk",
		620,
		defaultSettings(),
	);
	expect(conflict.unresolved[0]).toContain("Doctor");
});
test("excluded sessions stay in history and stop influencing the median", () => {
	const logs = [15, 25, 30, 90].map((m, i) =>
		parseLog({
			id: "2026-12-" + (11 + i),
			activities: [{ ...activity, state: "completed", elapsed: m * 60000 }],
			excludedTimes: i === 3 ? ["walk"] : [],
		})!,
	);
	expect(typicalMinutes(logs, "walk", "2026-12-15")).toEqual({ count: 3, minutes: 25 });
	expect(logs[3]?.activities?.[0]?.elapsed).toBe(5400000);
});
test("SQLite record store reopens offline with timer, carryover, routine and rollback intact", async () => {
	const id = "2026-12-19";
	const driver = memoryDriver();
	const store = await RecordStore.open(driver);
	await store.put("daily-days", id, { ...emptyLog(id), activities: [activity], carry: [block] });
	await store.put("daily-plans", id, {
		id,
		blocks: [block],
		previous: { blocks: [], routines: [] },
		routines: [{ block, cadence: "Every day", weekday: 6 }],
		createdAt: new Date().toISOString(),
	});
	const reopened = await RecordStore.open(driver);
	const log = parseLog(await reopened.get("daily-days", id));
	const plan = parsePlan(await reopened.get("daily-plans", id));
	expect(log?.carry?.[0]?.id).toBe("walk");
	expect(elapsedMs(log!.activities![0]!, 61000)).toBe(60000);
	expect(plan?.previous?.blocks).toEqual([]);
	expect(plan?.routines?.[0]?.block.recovery).toBe(10);
	expect(await reopened.pending(10)).toHaveLength(2);
});
